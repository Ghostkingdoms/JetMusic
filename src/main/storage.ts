import { app } from 'electron'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs'
import { join } from 'node:path'

const BACKUP_DIR_NAME = 'backups'
/** Nombre de copies horodatées conservées par fichier. */
const MAX_BACKUPS = 20
/** Délai minimal entre deux copies horodatées d'un même fichier. */
const SNAPSHOT_INTERVAL_MS = 10 * 60 * 1000

export interface JsonReadResult<T> {
  data: T | null
  /** Nom du fichier de secours utilisé pour restaurer le fichier principal (null si aucun). */
  recoveredFrom: string | null
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function userDataDir(): string {
  return app.getPath('userData')
}

function userDataFile(fileName: string): string {
  return join(userDataDir(), fileName)
}

function backupDir(): string {
  return join(userDataDir(), BACKUP_DIR_NAME)
}

function pad(value: number, length = 2): string {
  return String(value).padStart(length, '0')
}

/** Horodatage lisible et triable : AAAAMMJJ-HHMMSS. */
export function timestamp(date = new Date()): string {
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-` +
    `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
  )
}

/** Date courte AAAAMMJJ pour les noms de sauvegarde exportés. */
export function dayStamp(date = new Date()): string {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`
}

function backupPrefix(fileName: string): string {
  return fileName.replace(/\.json$/i, '')
}

function listBackups(fileName: string): string[] {
  const dir = backupDir()
  const prefix = `${backupPrefix(fileName)}-`
  try {
    return readdirSync(dir)
      .filter((name) => name.startsWith(prefix) && name.endsWith('.json'))
      .sort()
      .reverse()
  } catch {
    return []
  }
}

function pruneBackups(fileName: string): void {
  const dir = backupDir()
  const backups = listBackups(fileName)
  for (const stale of backups.slice(MAX_BACKUPS)) {
    try {
      rmSync(join(dir, stale), { force: true })
    } catch {
      // Copie déjà supprimée ou verrouillée : sans conséquence.
    }
  }
}

function readJsonFile<T>(filePath: string, validate: (value: unknown) => value is T): T | null {
  try {
    const raw = readFileSync(filePath, 'utf8')
    const parsed: unknown = JSON.parse(raw)
    return validate(parsed) ? parsed : null
  } catch {
    return null
  }
}

/** Écriture atomique : fichier temporaire puis renommage par-dessus l'original. */
function writeAtomic(filePath: string, value: unknown): void {
  mkdirSync(userDataDir(), { recursive: true })
  const tempPath = `${filePath}.${process.pid}.tmp`
  writeFileSync(tempPath, JSON.stringify(value, null, 2), 'utf8')
  try {
    renameSync(tempPath, filePath)
  } catch (error) {
    try {
      rmSync(tempPath, { force: true })
    } catch {
      // ignoré
    }
    throw error
  }
}

/** Copie horodatée (au plus une toutes les 10 minutes) du fichier valide avant modification. */
function snapshotExisting(filePath: string, fileName: string): void {
  const dir = backupDir()
  mkdirSync(dir, { recursive: true })
  const backups = listBackups(fileName)
  let shouldSnapshot = backups.length === 0
  if (!shouldSnapshot) {
    try {
      const latest = statSync(join(dir, backups[0]))
      shouldSnapshot = Date.now() - latest.mtimeMs >= SNAPSHOT_INTERVAL_MS
    } catch {
      shouldSnapshot = true
    }
  }
  if (!shouldSnapshot) return
  let target = join(dir, `${backupPrefix(fileName)}-${timestamp()}.json`)
  if (existsSync(target)) {
    // Deux sauvegardes dans la même seconde : on rend le nom unique.
    target = join(dir, `${backupPrefix(fileName)}-${timestamp()}-${Date.now() % 1000}.json`)
  }
  copyFileSync(filePath, target)
  pruneBackups(fileName)
}

export function writeJsonWithBackup<T>(
  fileName: string,
  value: T,
  validate: (value: unknown) => value is T
): void {
  const filePath = userDataFile(fileName)
  if (existsSync(filePath)) {
    const current = readJsonFile(filePath, validate)
    if (current !== null) {
      try {
        // Dernière version valide connue : sert de secours immédiat.
        copyFileSync(filePath, `${filePath}.bak`)
      } catch {
        // ignoré : la copie horodatée reste disponible.
      }
      try {
        snapshotExisting(filePath, fileName)
      } catch (error) {
        console.warn(`[JetMusic] Sauvegarde de ${fileName} impossible :`, error)
      }
    }
  }
  writeAtomic(filePath, value)
}

/**
 * Lit un fichier JSON avec récupération automatique : fichier principal,
 * puis `.bak`, puis copies horodatées de la plus récente à la plus ancienne.
 * Si le fichier principal est restauré, il est réécrit immédiatement.
 */
export function readJsonWithRecovery<T>(
  fileName: string,
  validate: (value: unknown) => value is T
): JsonReadResult<T> {
  const filePath = userDataFile(fileName)
  const main = readJsonFile(filePath, validate)
  if (main !== null) return { data: main, recoveredFrom: null }

  const candidates: string[] = [`${filePath}.bak`]
  for (const name of listBackups(fileName)) {
    candidates.push(join(backupDir(), name))
  }
  for (const candidate of candidates) {
    const data = readJsonFile(candidate, validate)
    if (data === null) continue
    try {
      writeAtomic(filePath, data)
    } catch (error) {
      console.warn(`[JetMusic] Restauration de ${fileName} impossible à réécrire :`, error)
    }
    console.warn(`[JetMusic] ${fileName} restauré depuis ${candidate}`)
    return { data, recoveredFrom: candidate }
  }
  return { data: null, recoveredFrom: null }
}

/**
 * Crée au démarrage une copie horodatée du jour pour chaque fichier valide
 * (même si aucune modification n'a eu lieu depuis longtemps).
 */
export function ensureDailyBackup(fileName: string, validate: (value: unknown) => value is unknown): void {
  const filePath = userDataFile(fileName)
  if (readJsonFile(filePath, validate) === null) return
  const todayPrefix = `${backupPrefix(fileName)}-${dayStamp()}-`
  if (listBackups(fileName).some((name) => name.startsWith(todayPrefix))) return
  try {
    mkdirSync(backupDir(), { recursive: true })
    copyFileSync(filePath, join(backupDir(), `${backupPrefix(fileName)}-${timestamp()}.json`))
    pruneBackups(fileName)
  } catch (error) {
    console.warn(`[JetMusic] Copie quotidienne de ${fileName} impossible :`, error)
  }
}

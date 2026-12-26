#!/usr/bin/env node
/**
 * Build the Capacitor Android project on a developer machine.
 *
 * `npm run android:release` / `npm run android:debug` run `android:sync`
 * first and then call this script. The script discovers the Android SDK and
 * Android Studio's bundled JDK, keeps Gradle caches inside this project, and
 * uses a cached Gradle only when it matches the wrapper version.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const androidDir = join(root, 'android')
const variant = process.argv[2] === 'debug' ? 'debug' : process.argv[2] === 'release' ? 'release' : null

if (!variant) {
  console.error('Usage: node scripts/android-build.mjs <debug|release>')
  process.exit(1)
}

const fail = (message) => {
  console.error(`\n[android] ${message}`)
  process.exit(1)
}

const env = { ...process.env }
const home = homedir()
const firstDirectory = (...candidates) => candidates.find((candidate) => candidate && existsSync(candidate))

const sdk = firstDirectory(
  env.ANDROID_HOME,
  env.ANDROID_SDK_ROOT,
  join(home, 'Library', 'Android', 'sdk'),
  join(home, 'Android', 'Sdk'),
  env.LOCALAPPDATA && join(env.LOCALAPPDATA, 'Android', 'Sdk'),
)
if (!sdk) {
  fail('Android SDK not found. Open Android Studio once or set ANDROID_HOME, then retry.')
}
env.ANDROID_HOME = sdk
env.ANDROID_SDK_ROOT = sdk

if (!env.JAVA_HOME) {
  env.JAVA_HOME = firstDirectory(
    '/Applications/Android Studio.app/Contents/jbr/Contents/Home',
    join(home, 'Applications', 'Android Studio.app', 'Contents', 'jbr', 'Contents', 'Home'),
    '/opt/android-studio/jbr',
    '/usr/local/android-studio/jbr',
  )
}
if (!env.JAVA_HOME) {
  const java = spawnSync('java', ['-version'], { encoding: 'utf8' })
  if (java.status !== 0) {
    fail('No Android Studio JDK or java command found. Install Android Studio or set JAVA_HOME.')
  }
} else {
  env.PATH = `${join(env.JAVA_HOME, 'bin')}${delimiter}${env.PATH ?? ''}`
}
env.PATH = `${join(sdk, 'platform-tools')}${delimiter}${env.PATH ?? ''}`

if (variant === 'release' && !existsSync(join(androidDir, 'keystore.properties'))) {
  fail(
    'Release signing is not configured. Copy android/keystore.properties.example to ' +
      'android/keystore.properties, create a private keystore, and fill in its values.',
  )
}

// Keep caches with the project so a sandboxed or CI shell does not need to
// write to the user's global ~/.gradle directory.
env.GRADLE_USER_HOME ??= join(root, '.gradle')
env.ANDROID_USER_HOME ??= join(root, '.tmp', 'android-home')
mkdirSync(env.ANDROID_USER_HOME, { recursive: true })

const wrapperProperties = readFileSync(
  join(androidDir, 'gradle', 'wrapper', 'gradle-wrapper.properties'),
  'utf8',
)
const wrapperVersion = wrapperProperties.match(/gradle-([\d.]+)-(?:all|bin)\.zip/)?.[1]
const localGradle = (() => {
  const runtime = join(env.GRADLE_USER_HOME, 'runtime')
  if (!existsSync(runtime)) return null
  for (const entry of readdirSync(runtime).sort().reverse()) {
    if (wrapperVersion && entry !== `gradle-${wrapperVersion}`) continue
    if (!entry.startsWith('gradle-')) continue
    const executable = join(runtime, entry, 'bin', process.platform === 'win32' ? 'gradle.bat' : 'gradle')
    if (existsSync(executable)) return executable
  }
  return null
})()

const gradle = localGradle ?? join(androidDir, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew')
const args = []

// Some networks make dl.google.com's aapt2 download unreliable. On a local
// developer machine the highest installed build-tools' aapt2 can be used instead.
// Set AAPT2_PATH to choose a specific binary, or remove build-tools to let
// Android Gradle Plugin download its exact version normally.
const aapt2Override = (() => {
  if (env.AAPT2_PATH && existsSync(env.AAPT2_PATH)) return env.AAPT2_PATH
  const buildTools = join(sdk, 'build-tools')
  if (!existsSync(buildTools)) return null
  const versions = readdirSync(buildTools).sort((a, b) =>
    b.localeCompare(a, undefined, { numeric: true }),
  )
  for (const version of versions) {
    const candidate = join(buildTools, version, process.platform === 'win32' ? 'aapt2.exe' : 'aapt2')
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
  }
  return null
})()
if (aapt2Override) args.push(`-Pandroid.aapt2FromMavenOverride=${aapt2Override}`)

if (env.ANDROID_BUILD_OFFLINE === '1') args.push('--offline')
args.push(variant === 'debug' ? 'assembleDebug' : 'assembleRelease', '--console=plain')

console.log(`[android] Building ${variant} APK`)
console.log(`[android] SDK: ${sdk}`)
console.log(`[android] Gradle: ${gradle}`)
if (variant === 'release') console.log('[android] Signing with android/keystore.properties')

const result = spawnSync(gradle, args, {
  cwd: androidDir,
  env,
  stdio: 'inherit',
})
if (result.error) fail(result.error.message)
if (result.status !== 0) process.exit(result.status ?? 1)

const apk = join(androidDir, 'app', 'build', 'outputs', 'apk', variant, `app-${variant}.apk`)
console.log(`\n[android] APK: ${apk}`)

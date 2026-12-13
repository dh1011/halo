import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const lib = resolve(process.argv[2] ?? '../work/micropolis', 'apps/micropolis/src/lib')
const { default: initialize } = await import(pathToFileURL(join(lib, 'micropolisengine.js')))
const data = Uint8Array.from(readFileSync(join(lib, 'micropolisengine.data'))).buffer
const wasm = new WebAssembly.Module(readFileSync(join(lib, 'micropolisengine.wasm')))
const options = {
  instantiateWasm: (imports, receive) => {const instance=new WebAssembly.Instance(wasm,imports);globalThis.simMemory=Object.values(instance.exports).find(x=>x instanceof WebAssembly.Memory)??Object.values(imports).flatMap(v=>Object.values(v)).find(x=>x instanceof WebAssembly.Memory);return receive(instance,wasm)},
  getPreloadedPackage: () => data,
  print: () => {},
  printErr: console.error,
}
async function newEngine() {
  try {
    return await initialize({ ...options })
  } catch (error) {
    if (!/node environment|XMLHttpRequest|not compiled for this environment/i.test(String(error))) throw error
    const originalProcess = globalThis.process
    globalThis.window = { encodeURIComponent, location: { pathname: '/' } }
    globalThis.process = undefined
    try {
      return await initialize({ ...options })
    } finally {
      globalThis.process = originalProcess
      delete globalThis.window
    }
  }
}

const { WORLD_W: width, WORLD_H: height } = await newEngine()
const noOp = () => {}
const callbacks = Object.fromEntries(('autoGoto didGenerateMap didLoadCity didLoadScenario didLoseGame didSaveCity didTool didWinGame didntLoadCity didntSaveCity makeSound newGame saveCityAs sendMessage showBudgetAndWait showZoneStatus simulateRobots simulateChurch startEarthquake startGame startScenario updateBudget updateCityName updateDate updateDemand updateEvaluation updateFunds updateGameLevel updateHistory updateMap updateOptions updatePasses updatePaused updateSpeed updateTaxRate').split(' ').map(name => [name, noOp]))
function advance(city, steps) {
  for (let tick = 0; tick < steps; tick++) city.simTick()
}
async function withCity(name, seed, run) {
  const engine = await newEngine()
  const city = new engine.Micropolis()
  city.setCallback(new engine.JSCallback(callbacks), {})
  // The saved-city loader reseeds from wall time before its first simulation pass.
  const clock = Date.now
  Date.now = () => 1700000000000 + seed
  try {
    city.init()
    city.seedRandom(seed);city.generateSomeRandomCity()
  } finally {
    Date.now = clock
  }
  city.seedRandom(seed)
  city.setAutoBudget(true)
  city.setAutoBulldoze(false)
  city.enableDisasters = false
  city.setSpeed(3)
  city.setPasses(1)
  city.setAutoBulldoze(true);city.setFunds(20000);city.setCityTax(7)
  return run(city, engine)
}

const tile = (city, x, y) => city.getTile(x, y) & 1023
const road = value => (value >= 64 && value <= 207) || value === 237 || value === 238
function candidates(city) {
  const items = []
  for (let x = 1; x < width - 7; x++) {
    for (let y = 1; y < height - 7; y++) {
      if (!road(tile(city, x, y))) continue
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const tiles = []
        for (let distance = 1; distance <= 7; distance++) {
          const tx = x + dx * distance
          const ty = y + dy * distance
          const value = tile(city, tx, ty)
          if (road(value) && tiles.length > 0) items.push({ x, y, tiles })
          if (value !== 0) break
          tiles.push([tx, ty])
        }
      }
    }
  }
  return items
}

function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export { withCity, advance, tile, road, candidates, width, height, random }

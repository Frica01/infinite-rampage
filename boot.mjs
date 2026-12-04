// Lightweight entry: import failures are caught even before main evaluates.
try {
  const {startGame}=await import('./main.mjs')
  await startGame((value,label)=>window.rampageBoot.report(value,label))
  window.rampageBoot.ready()
} catch(error) {
  console.error('Game startup failed',error)
  window.rampageBoot.fail()
}

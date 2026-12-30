const test = require('node:test')
const assert = require('node:assert/strict')
const { EventEmitter } = require('node:events')

test('TemporarySubscriber removes attached listeners once and clears subscriptions on cleanup', () => {
  const { TemporarySubscriber } = require('../lib/TemporarySubscriber')
  const bot = new EventEmitter()
  const removed = []
  const origRemove = bot.removeListener.bind(bot)
  bot.removeListener = (event, listener) => {
    removed.push([event, listener])
    return origRemove(event, listener)
  }

  const sub = new TemporarySubscriber(bot)
  let count = 0
  const handler = () => { count++ }

  sub.subscribeTo('physicsTick', handler)
  assert.equal(bot.listenerCount('physicsTick'), 1)

  bot.emit('physicsTick')
  assert.equal(count, 1)

  sub.cleanup()
  assert.equal(bot.listenerCount('physicsTick'), 0)
  assert.equal(removed.length, 1)

  bot.emit('physicsTick')
  assert.equal(count, 1)

  sub.cleanup()
  assert.equal(removed.length, 1)
})

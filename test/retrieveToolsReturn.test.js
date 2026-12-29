const test = require('node:test')
const assert = require('node:assert/strict')
const { Vec3 } = require('vec3')

test('retrieveTools returns bot to original starting position after chest withdrawal', async () => {
  const { retrieveTools } = require('../lib/Inventory')
  const startPos = new Vec3(10, 64, -20)
  const chestA = new Vec3(30, 64, -20)
  const chestB = new Vec3(50, 64, -20)
  const visitedGoals = []
  let callbackPos = null

  const bot = {
    entity: { position: startPos.clone() },
    pathfinder: {
      goto: async (goal) => {
        visitedGoals.push(goal)
        bot.entity.position = new Vec3(goal.x, goal.y, goal.z)
      }
    },
    blockAt: (pos) => ({ position: pos }),
    openContainer: async (block) => {
      const hasTool = block.position.equals(chestB)
      return {
        containerItems: () => hasTool ? [{ type: 278, name: 'diamond_pickaxe', count: 1 }] : [],
        withdraw: async () => {},
        close: () => {}
      }
    }
  }

  await retrieveTools(
    bot,
    {
      toolFilter: () => true,
      toolCostFilter: () => 1,
      chestLocations: [chestA, chestB],
      maxTools: 1
    },
    () => {
      callbackPos = bot.entity.position.clone()
    }
  )

  assert.equal(visitedGoals.length, 3)
  assert.equal(bot.entity.position.x, 10)
  assert.equal(bot.entity.position.y, 64)
  assert.equal(bot.entity.position.z, -20)
  assert.deepEqual(callbackPos, startPos)
})

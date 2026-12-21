const assert = require('node:assert/strict')
const { test } = require('node:test')
const { Vec3 } = require('vec3')
const nbt = require('prismarine-nbt')
const { Tool } = require('../lib/Tool')
const { retrieveTools } = require('../lib/Inventory')

test('equipForBlock handles items with non-enchantment NBT and avoids unequipping an already-empty hand', async () => {
  let unequipped = false
  let equipped = null
  const damagedPick = {
    type: 257,
    name: 'iron_pickaxe',
    nbt: nbt.comp({ Damage: nbt.int(5) })
  }
  const bot = {
    entity: { effects: {} },
    getEquipmentDestSlot: () => 36,
    inventory: {
      slots: new Array(46).fill(null),
      items: () => [damagedPick],
      emptySlotCount: () => 0
    },
    equip: async (item) => { equipped = item },
    unequip: async () => { unequipped = true }
  }
  const tool = new Tool(bot)

  const dirtBlock = {
    canHarvest: () => true,
    digTime: (heldType, _creative, _water, _notGround, enchants) => {
      assert.ok(Array.isArray(enchants))
      return 15
    }
  }
  await tool.equipForBlock(dirtBlock)
  assert.equal(unequipped, false)
  assert.equal(equipped, null)

  const stoneBlock = {
    canHarvest: (heldType) => heldType === 257,
    digTime: (heldType, _creative, _water, _notGround, enchants) => {
      assert.ok(Array.isArray(enchants))
      return heldType === 257 ? 8 : 100
    }
  }
  await tool.equipForBlock(stoneBlock, { requireHarvest: true })
  assert.equal(equipped, damagedPick)
})

test('retrieveTools closes empty chests and chests where withdraw rejects', async () => {
  const closed = []
  const emptyChest = {
    items: () => [],
    withdraw: async () => {},
    close: () => closed.push('empty')
  }
  const failingChest = {
    items: () => [{ name: 'iron_pickaxe', type: 257, metadata: 0, count: 1 }],
    withdraw: async () => { throw new Error('withdraw rejected') },
    close: () => closed.push('failing')
  }
  const chests = new Map([
    ['1,64,0', emptyChest],
    ['3,64,0', failingChest]
  ])
  const bot = {
    entity: { position: new Vec3(0, 64, 0) },
    pathfinder: { goto: async () => {} },
    blockAt: (pos) => ({ position: pos }),
    openChest: async (b) => chests.get(`${b.position.x},${b.position.y},${b.position.z}`)
  }

  await assert.rejects(
    () => retrieveTools(bot, {
      chestLocations: [new Vec3(1, 64, 0), new Vec3(3, 64, 0)],
      toolFilter: (i) => i.name.includes('pickaxe'),
      toolCostFilter: () => 1
    }),
    /withdraw rejected/
  )
  assert.deepEqual(closed, ['empty', 'failing'])
})

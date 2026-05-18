const {
  createRoomBlock,
  listRoomBlocks,
  releaseRoomBlock,
  updateRoomBlock,
} = require('../../services/roomBlock.service')
const { serializeRoomBlock } = require('../../serializers/roomBlock.serializer')

async function listAdminRoomBlocks(_req, res) {
  const blocks = await listRoomBlocks()
  res.json({ blocks: blocks.map(serializeRoomBlock) })
}

async function createAdminRoomBlock(req, res) {
  const block = await createRoomBlock(req.body)
  res.status(201).json({ block: serializeRoomBlock(block) })
}

async function updateAdminRoomBlock(req, res) {
  const block = await updateRoomBlock(Number(req.params.id), req.body)
  res.json({ block: serializeRoomBlock(block) })
}

async function releaseAdminRoomBlock(req, res) {
  const block = await releaseRoomBlock(Number(req.params.id), req.body)
  res.json({ block: serializeRoomBlock(block) })
}

module.exports = {
  createAdminRoomBlock,
  listAdminRoomBlocks,
  releaseAdminRoomBlock,
  updateAdminRoomBlock,
}

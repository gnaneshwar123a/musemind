import express from "express"
import cors from "cors"
import { MongoClient, ObjectId } from "mongodb"
import dotenv from "dotenv"
dotenv.config()
const app = express()
app.use(cors())
app.use(express.json())
const uri = process.env.MONGODB_URI
const client = new MongoClient(uri)
let col
async function init() {
  await client.connect()
  const db = client.db("musemind")
  col = db.collection("ideas")
}
init()
app.get("/api/health", (req, res) => res.json({ ok: true }))
app.get("/api/ideas", async (req, res) => {
  const skip = parseInt(req.query.skip || "0")
  const limit = parseInt(req.query.limit || "20")
  const cursor = col.find({}).sort({ _id: -1 }).skip(skip).limit(limit)
  const items = await cursor.toArray()
  res.json(items)
})
app.post("/api/ideas", async (req, res) => {
  const { text, tags, mood } = req.body
  if (!text) return res.status(400).json({ error: "text required" })
  const doc = { text, tags: Array.isArray(tags) ? tags : [], mood: mood || "calm", createdAt: new Date() }
  const r = await col.insertOne(doc)
  res.json({ ...doc, _id: r.insertedId })
})
app.put("/api/ideas/:id", async (req, res) => {
  const id = req.params.id
  const { text, tags, mood } = req.body
  const update = {}
  if (text !== undefined) update.text = text
  if (tags !== undefined) update.tags = tags
  if (mood !== undefined) update.mood = mood
  await col.updateOne({ _id: new ObjectId(id) }, { $set: update })
  const doc = await col.findOne({ _id: new ObjectId(id) })
  res.json(doc)
})
app.delete("/api/ideas/:id", async (req, res) => {
  const id = req.params.id
  await col.deleteOne({ _id: new ObjectId(id) })
  res.json({ ok: true })
})
const port = process.env.PORT || 3001
app.listen(port, () => {})
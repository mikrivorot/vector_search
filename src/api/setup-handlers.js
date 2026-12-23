const { randomUUID } = require("node:crypto");

function createSetupHandlers({ enabled, backends }) {
  const tasks = new Map();
  let active = false;

  async function start(req, res) {
    const backend = req.params.backend;
    if (!enabled()) return res.status(503).send({ error: "Dataset setup is disabled" });
    if (!Object.hasOwn(backends, backend)) return res.status(404).send({ error: "Unknown database" });
    if (active) return res.status(409).send({ error: "Another dataset setup is already running" });

    active = true;
    try {
      if (await backends[backend].hasReviews()) {
        active = false;
        return res.status(409).send({ error: "Database already contains reviews" });
      }
    } catch (error) {
      active = false;
      console.error(`Error checking ${backend} reviews:`, error);
      return res.status(500).send({ error: "Could not check the database; see server logs" });
    }

    const task = { id: randomUUID(), backend, status: "running", stage: "starting" };
    tasks.set(task.id, task);
    setImmediate(async () => {
      try {
        await backends[backend].load((stage) => {
          task.stage = stage;
        });
        task.status = "completed";
        task.stage = "completed";
      } catch (error) {
        console.error(`${backend} dataset setup failed:`, error);
        task.status = "failed";
        task.error = "Dataset setup failed; see server logs. Partial data may have been inserted.";
      } finally {
        active = false;
      }
    });
    return res.status(202).send({ ...task });
  }

  function status(req, res) {
    if (!enabled()) return res.status(503).send({ error: "Dataset setup is disabled" });
    const task = tasks.get(req.params.taskId);
    if (!task || task.backend !== req.params.backend) return res.status(404).send({ error: "Task not found" });
    return res.status(200).send({ ...task });
  }

  return { start, status };
}

module.exports = { createSetupHandlers };

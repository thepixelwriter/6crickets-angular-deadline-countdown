const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

app.get('/api/deadline', (req, res) => {
  res.json({ secondsLeft: 3600 });
});

app.listen(port, () => {
  console.log(`Deadline API listening at http://localhost:${port}/api/deadline`);
});

const { exec } = require("child_process");

const ports = [];

for (let i = 5173; i <= 5196; i++) {
  ports.push(i);
}

ports.forEach((port) => {
  exec(`netstat -ano | findstr :${port}`, (err, stdout) => {
    if (!stdout) return;

    const lines = stdout.trim().split("\n");

    lines.forEach((line) => {
      const parts = line.trim().split(/\s+/);
      const pid = parts[parts.length - 1];

      exec(`taskkill /F /PID ${pid}`, () => {
        console.log(`Killed PID ${pid} on port ${port}`);
      });
    });
  });
});
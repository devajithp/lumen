import app from './app.js';
import { config } from './config.js';
import connectDB from './db-connection/connection.js';

await connectDB();
app.listen(config.PORT, () => {
  console.log(`Server is running on port ${config.PORT}`);
});

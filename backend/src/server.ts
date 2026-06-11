import { app } from "./app";
import { env } from "./config/env";

app.listen(env.PORT, () => {
  console.log(`SenRDV backend démarré sur http://localhost:${env.PORT}`);
});

import { app, setupApp } from "../server/index";

// Initialize the app
setupApp().catch(err => {
    console.error("Failed to setup app", err);
});

export default app;

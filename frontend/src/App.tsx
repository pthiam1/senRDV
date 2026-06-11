import { ThemeProvider } from "./providers/ThemeProvider";
import { AppRouter } from "./app/AppRouter";
import "./App.css";

function App() {
  return (
    <ThemeProvider>
      <AppRouter />
    </ThemeProvider>
  );
}

export default App;

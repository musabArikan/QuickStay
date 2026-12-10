import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { ClerkProvider } from "@clerk/clerk-react";
import "./index.css";
import App from "./App.jsx";
import { store } from "./store/index.js";
import { AppProvider } from "./context/AppContext.jsx";

const PUBLISHABLE_KEY = (
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || ""
).trim();

const RootTree = (
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <AppProvider hasClerk={Boolean(PUBLISHABLE_KEY)}>
          <App />
        </AppProvider>
      </BrowserRouter>
    </Provider>
  </StrictMode>
);

createRoot(document.getElementById("root")).render(
  PUBLISHABLE_KEY ? (
    <ClerkProvider publishableKey={PUBLISHABLE_KEY} afterSignOutUrl="/">
      {RootTree}
    </ClerkProvider>
  ) : (
    RootTree
  )
);

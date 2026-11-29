import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import "bootstrap/dist/css/bootstrap.min.css";
import "./index.css";

import App from "./App.jsx";
import { EventosProvider } from "./context/EventosContext.jsx";
import { SesionProvider } from "./context/SesionContext.jsx";
import { TiendaProvider } from "./context/TiendaContext.jsx";

createRoot(document.getElementById("root")).render(
    <StrictMode>
        <SesionProvider>
            <BrowserRouter>
                <EventosProvider>
                    <TiendaProvider>
                        <App />
                    </TiendaProvider>
                </EventosProvider>
            </BrowserRouter>
        </SesionProvider>
    </StrictMode>
);

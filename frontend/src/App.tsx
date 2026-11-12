import Router from './router/Router.tsx'
import {BrowserRouter, useLocation} from "react-router-dom";
import {useEffect, useRef} from "react";
import {trackPageView} from "./analytics.ts";

// Отправка просмотров страниц в Метрику при навигации (no-op, если Метрика не подключена)
const RouteTracker = () => {
  const location = useLocation();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    trackPageView(window.location.href);
  }, [location.pathname, location.search]);
  return null;
};

function App() {

  return (
      <BrowserRouter>
        <RouteTracker />
        <div className="bg-linear-to-b from-slate-100 via-sky-50 to-blue-100 w-full min-h-screen">
          <Router />
        </div>
      </BrowserRouter>
  )
}

export default App

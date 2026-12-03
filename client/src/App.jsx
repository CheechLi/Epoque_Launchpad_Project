import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useLocation,
} from "react-router-dom";

import Explore from "./pages/Explore";
import WatchDetail from "./pages/WatchDetail";
import Recommend from "./pages/Recommend";
import "./App.css";

function AppRoutes() {
  const location = useLocation();

  return (
    <>
      <div hidden={location.pathname !== "/"}>
        <Explore />
      </div>

      <div hidden={location.pathname !== "/recommend"}>
        <Recommend />
      </div>

      <Routes>
        <Route path="/" element={null} />

        <Route path="/recommend" element={null} />

        <Route
          path="/watches/:id"
          element={<WatchDetail />}
        />

        <Route
          path="*"
          element={
            <main className="container">
              <h1>Page Not Found</h1>
              <Link to="/">Back to Explore</Link>
            </main>
          }
        />
      </Routes>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
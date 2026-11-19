import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import Header from "../Header/Header";
import "./MainLayout.css";

function MainLayout() {
  const location = useLocation();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  let pageTitle = "TK ProcurePoint";
  switch (location.pathname) {
    case "/":
      pageTitle = "POB";
      break;
    case "/draft-bills":
      pageTitle = "Draft Bills";
      break;
    case "/items":
      pageTitle = "Items";
      break;
    case "/suppliers":
      pageTitle = "Suppliers";
      break;
    case "/purchase-history":
      pageTitle = "Purchase History";
      break;
    default:
      if (location.pathname.startsWith("/view-bill")) {
        pageTitle = "View Bill";
      } else {
        pageTitle = "TK ProcurePoint";
      }
      break;
  }
  document.title = pageTitle;

  const NavBT = ({ page, route, image }: any) => (
    <NavLink
      className={({ isActive }) => (isActive ? "link-nav active" : "link-nav")}
      to={route}
      title={page}
    >
      <img src={`/${image}.png`} alt={page} />
      <span>{page}</span>
      <div className="div-selected"></div>
    </NavLink>
  );

  return (
    <div className="layout-wrapper">
      <Header />
      <div
        className={`grid-main-layout${isSidebarCollapsed ? " collapsed" : ""}`}
      >
        <div
          className={`div-sidebar${isSidebarCollapsed ? " collapsed" : ""}`}
        >
          <div className="top-margin">
            <div className="div-click">
              <button
                type="button"
                className="sidebar-toggle-btn"
                aria-label={
                  isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
                }
                title={
                  isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
                }
                onClick={() => setIsSidebarCollapsed((prev) => !prev)}
              >
                {isSidebarCollapsed ? ">" : "<"}
              </button>
            </div>

            <div className="div-u"></div>
          </div>
          <div className="div-nav">
            <NavBT image={"procurement"} page={"POB"} route={"/"} />
            <NavBT
              image={"draft-bills"}
              page={"Draft Bills"}
              route={"/draft-bills"}
            />
            <NavBT image={"items"} page={"Items"} route={"/items"} />
            <NavBT
              image={"suppliers"}
              page={"Suppliers"}
              route={"/suppliers"}
            />
            <NavBT
              image={"purchase-history"}
              page={"Purchase History"}
              route={"/purchase-history"}
            />
          </div>
        </div>
        <div className="div-content">
          <h1 className="h1-page">{pageTitle}</h1>
          <div className="div-u"></div>
          <div className="div-outlet">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}

export default MainLayout;

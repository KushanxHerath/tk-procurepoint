import { NavLink, Outlet, useLocation } from "react-router-dom";
import Header from "../Header/Header";
import { usePermissionStore } from "../../stores/permissionStore";
import "./MainLayout.css";

function MainLayout() {
  const location = useLocation();
  const canViewCredit = usePermissionStore((state) =>
    state.can("viewCreditPurchases"),
  );
  const canViewReports = usePermissionStore((state) =>
    state.can("viewReports"),
  );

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
    case "/items/edit-multiple/default-uprice":
      pageTitle = "Edit Multiple Unit Prices";
      break;
    case "/suppliers":
      pageTitle = "Suppliers";
      break;
    case "/credit-purchases":
      pageTitle = "Credit Purchases";
      break;
    case "/purchase-history":
      pageTitle = "Purchase History";
      break;
    case "/reports":
      pageTitle = "Reports";
      break;
    case "/profile":
      pageTitle = "My Profile";
      break;
    default:
      if (location.pathname.startsWith("/view-bill")) {
        pageTitle = "View Bill";
      } else if (location.pathname.startsWith("/configurations")) {
        pageTitle = "Configurations";
      } else {
        pageTitle = "TK ProcurePoint";
      }
      break;
  }
  document.title = pageTitle;

  const NavTab = ({
    page,
    route,
    image,
  }: {
    page: string;
    route: string;
    image: string;
  }) => (
    <NavLink
      end={route === "/"}
      className={({ isActive }) =>
        isActive ? "top-nav-tab active" : "top-nav-tab"
      }
      to={route}
    >
      <img src={`/${image}.png`} alt={page} />
      <span>{page}</span>
      <div className="top-nav-indicator" />
    </NavLink>
  );

  return (
    <div className="layout-wrapper">
      <Header />

      <nav className="top-navbar" aria-label="Main Navigation">
        <div className="top-nav-tabs">
          <NavTab image="procurement" page="POB" route="/" />
          <NavTab image="draft-bills" page="Draft Bills" route="/draft-bills" />
          <NavTab image="items" page="Items" route="/items" />
          <NavTab image="suppliers" page="Suppliers" route="/suppliers" />
          {canViewCredit && (
            <NavTab
              image="credit-purchases"
              page="Credit Purchases"
              route="/credit-purchases"
            />
          )}
          <NavTab
            image="purchase-history"
            page="Purchase History"
            route="/purchase-history"
          />
          {canViewReports && (
            <NavTab image="reports" page="Reports" route="/reports" />
          )}
          <NavTab
            image="configurations"
            page="Configurations"
            route="/configurations"
          />
        </div>
      </nav>

      <div className="div-content">
        <h1 className="h1-page">{pageTitle}</h1>
        <div className="div-u"></div>
        <div className="div-outlet">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export default MainLayout;

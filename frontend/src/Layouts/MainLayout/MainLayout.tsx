import { Link, NavLink, Outlet, useNavigate } from "react-router-dom"
import Header from "../Header/Header"
import './MainLayout.css'

function MainLayout() {

  const NavBT = ({page, route, image}:any) => (
    // const navigate = useNavigate();
      <NavLink className={({isActive}) => isActive ? 'link-nav active' : 'link-nav'} to={route}>
        <img src={`${image}.png`} alt="" />
        <span>{page}</span>
        <div className="div-selected"></div>
      </NavLink>
  )

  return (
    <div>
      <Header/>
      <div className="grid-main-layout">
        <div className="div-sidebar">
          <div className="top-margin">
            
            <div className="div-click">
              <button>{'<'}</button>
            </div>
            
            <div className="div-u"></div>
          </div>
          <div className="div-nav">
            <NavBT image={"procurement"} page={"POB"} route={"/"}/>
            <NavBT image={"draft-bills"} page={"Draft Bills"} route={"/draft-bills"}/>
            <NavBT image={"items"} page={"Items"} route={"/items"}/>
            <NavBT image={"suppliers"} page={"Suppliers"} route={"/suppliers"}/>
            <NavBT image={"purchase-history"} page={"Purchase History"} route={"/purchase-history"}/>
          </div>
        </div>
        <Outlet/>
      </div>
    </div>
  )
}

export default MainLayout
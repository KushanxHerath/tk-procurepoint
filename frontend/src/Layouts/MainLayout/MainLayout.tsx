import { Outlet } from "react-router-dom"
import Header from "../Header/Header"
import './MainLayout.css'

function MainLayout() {
  const NavBT = () => (<div className="div-nav-bt">
              <button className="bt-nav">
                <img src="procument.png" alt="" />
                <span>POB</span>
              </button>
            </div>)

  const NavBTSelected = () => (
    <div className="div-nav-bt selected">
      <button className="bt-nav">
        <img src="draft-bills.png" alt="" />
        <span>Draft Bills</span>
        <div className="div-selected"></div>
      </button>
    </div>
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
            <NavBT/>
            <NavBTSelected/>
          </div>
        </div>
        <Outlet/>
      </div>
    </div>
  )
}

export default MainLayout
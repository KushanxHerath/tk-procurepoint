import { Outlet } from "react-router-dom"
import Header from "../Header/Header"


function MainLayout() {
  return (
    <div>
      <Header/>
      <div className="grid-main-layout"></div>
      <Outlet/>
    </div>
  )
}

export default MainLayout
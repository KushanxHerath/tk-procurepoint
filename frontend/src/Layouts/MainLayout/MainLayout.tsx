import { Outlet } from "react-router-dom"


function MainLayout() {
  return (
    <div>MainLayout
        <div>Hi</div>
        <div>{<Outlet/>}</div>
    </div>
  )
}

export default MainLayout
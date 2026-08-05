import './ButtonList.css'

function ButtonList({children}: {children: React.ReactNode}) {
  return (
        <div className="div-button-list">
            {children}
        </div>
  )
}

export default ButtonList
import ButtonList from '../../Layouts/ButtonList/ButtonList'
import './POB.css'

function POB() {
  return (
    <>
      <ButtonList>
        <button className="btn orng">+ Add Item</button>
        <div style={{flexGrow:1}}></div>
        <button className="btn bo">Save as Draft</button>
        <button className="btn bo">Create New Bill</button>
        <button className="btn orng lft">Save & Print</button>
      </ButtonList>
    </>
  )
}

export default POB
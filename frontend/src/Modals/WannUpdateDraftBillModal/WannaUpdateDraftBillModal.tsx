function WannaUpdateDraftBillModal(props: any) {
    return (
        <div className="modal overlay">
            <div
                className="container-modal updateDraftBill"
                role="dialog"
                aria-modal="true"
                aria-labelledby="updateDraftBill-title"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="div-header" style={{ padding: "30px 15px" }}>
                    <h3 id="updateDraftBilll-title">
                        You are Going to Create a New Invoice
                    </h3>
                    <h4>
                        Do you want to save the changes before creating the new
                        bill?
                    </h4>
                </div>

                <div
                    className="div-formgroup actions"
                    style={{ padding: "20px 0px" }}
                >
                    <button type="button" className="btn" onClick={props.onNo}>
                        No
                    </button>

                    <button
                        type="button"
                        className="btn orng"
                        onClick={props.onYes}
                    >
                        Yes
                    </button>
                </div>
            </div>
        </div>
    );
}

export default WannaUpdateDraftBillModal;

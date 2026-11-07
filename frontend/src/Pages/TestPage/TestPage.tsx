import { useEffect, useState } from "react";
import { useItemStore } from "../../stores/itemStore";
import type { Item } from "../../types/types";
import "./TestPage.css";
import Select from "react-select";

const nullItem = {
    _id: "",
    code: 0,
    name: "",
    type: "",
    unitPrice: 0.0,
    createdAt: "",
    updatedAt: "",
};

const customStyles = {
    control: (prev: any) => ({
        ...prev,
        fontSize: "14px",
        width: "250px",
        minHeight: "32px", // මෙතනින් තමයි මුළු box එකේම අවම උස පාලනය වෙන්නේ
        height: "32px", // අවශ්‍ය නම් උස තවත් අඩු කරන්න පුළුවන් (උදා: 28px හෝ 30px)
        borderColor: "#ccc",
    }),

    valueContainer: (prev: any) => ({
        ...prev,
        padding: "0px 8px", // අකුරු වටා ඇති ඉඩ ප්‍රමාණය (padding) අඩු කර ඇත
        height: "30px",
        display: "flex",
        alignItems: "center",
    }),

    indicatorsContainer: (prev: any) => ({
        ...prev,
        height: "30px",
        display: "flex",
        alignItems: "center",
    }),

    // ඊතල අයිකනය (arrow) තියෙන තැන padding ඉවත් කිරීමට
    dropdownIndicator: (prev: any) => ({
        ...prev,
        padding: "0px 4px",
    }),

    // Clear button එක (තියෙනවා නම්)
    clearIndicator: (prev: any) => ({
        ...prev,
        padding: "0px 4px",
    }),

    menu: (prev: any) => ({
        ...prev,
        width: "270px",
    }),

    option: (prev: any) => ({
        ...prev,
        fontSize: "14px",
    }),
};

function TestPage() {
    const items = useItemStore((state) => state.items);

    const options = [
        ...items.map((item) => ({
            value: item._id,
            label: item.name,
        })),
    ];
    const [selectedItem, setSelectedItem] = useState<Item>(nullItem);

    useEffect(() => {
        if (!selectedItem) return;
        console.log("New Item Selected", selectedItem.name);
    }, [selectedItem]);

    return (
        <div style={{ height: "600px" }}>
            <Select
                // classNames prop එක මෙතැනින් ඉවත් කළා
                styles={customStyles}
                options={options}
                onChange={(option) => {
                    setSelectedItem(
                        items.find((item) => item._id === option?.value) ??
                            nullItem,
                    );
                }}
            />
        </div>
    );
}

export default TestPage;

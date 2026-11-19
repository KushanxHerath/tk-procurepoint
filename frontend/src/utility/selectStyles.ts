import type { GroupBase, StylesConfig } from "react-select";

export interface UnifiedSelectStyleOptions {
    width?: string;
    menuWidth?: string;
    height?: string;
    minHeight?: string;
}

/**
 * Unified react-select styles matching the DateRangePicker dropdown surface (#fffbf7),
 * option hover (#eddccb), active orange (#fd6100), popup border (#4b4b4b), and control (#f5f5f5).
 */
export function createUnifiedSelectStyles<
    Option,
    IsMulti extends boolean = false,
    Group extends GroupBase<Option> = GroupBase<Option>,
>(
    options: UnifiedSelectStyleOptions = {},
): StylesConfig<Option, IsMulti, Group> {
    const controlHeight = options.height ?? "38px";
    const controlMinHeight = options.minHeight ?? controlHeight;
    const innerHeight = `${Math.max(26, parseInt(controlHeight, 10) - 2)}px`;

    return {
        control: (base, state) => ({
            ...base,
            minHeight: controlMinHeight,
            height: controlHeight,
            width: options.width ?? "100%",
            fontSize: "14px",
            backgroundColor: "#f5f5f5",
            borderRadius: "6px",
            borderColor: state.isFocused ? "#fd6100" : "#b9b9b9",
            boxShadow: state.isFocused
                ? "0 0 0 3px rgba(253, 97, 0, 0.15)"
                : "none",
            cursor: state.isDisabled ? "not-allowed" : "pointer",
            transition: "border-color 0.15s ease, box-shadow 0.15s ease",
            "&:hover": {
                borderColor: state.isFocused ? "#fd6100" : "#8f8f8f",
            },
        }),
        valueContainer: (base) => ({
            ...base,
            height: innerHeight,
            padding: "0 10px",
        }),
        input: (base) => ({
            ...base,
            margin: 0,
            padding: 0,
            color: "#3b322b",
            fontWeight: 500,
        }),
        singleValue: (base) => ({
            ...base,
            color: "#3b322b",
            fontWeight: 500,
        }),
        placeholder: (base) => ({
            ...base,
            color: "#8b7d75",
            fontWeight: 500,
        }),
        indicatorsContainer: (base) => ({
            ...base,
            height: innerHeight,
        }),
        dropdownIndicator: (base) => ({
            ...base,
            padding: "0 6px",
            color: "#8b7d75",
            transition: "color 0.15s ease",
            "&:hover": {
                color: "#fd6100",
            },
        }),
        clearIndicator: (base) => ({
            ...base,
            padding: "0 4px",
            color: "#8b7d75",
            transition: "color 0.15s ease",
            "&:hover": {
                color: "#fd6100",
            },
        }),
        menuPortal: (base) => ({
            ...base,
            zIndex: 9999,
        }),
        menu: (base) => ({
            ...base,
            width: options.menuWidth ?? options.width ?? "100%",
            backgroundColor: "#fffbf7",
            borderRadius: "8px",
            border: "1px solid #4b4b4b",
            boxShadow: "0 10px 30px rgba(0, 0, 0, 0.14)",
            padding: "4px",
            zIndex: 50,
            overflow: "hidden",
        }),
        menuList: (base) => ({
            ...base,
            padding: "2px",
            backgroundColor: "#fffbf7",
        }),
        option: (base, state) => ({
            ...base,
            fontSize: "14px",
            fontWeight: state.isSelected ? 600 : 500,
            padding: "8px 12px",
            borderRadius: "5px",
            marginBottom: "2px",
            cursor: "pointer",
            backgroundColor: state.isSelected
                ? "#fd6100"
                : state.isFocused
                  ? "#eddccb"
                  : "#fffbf7",
            color: state.isSelected ? "#ffffff" : "#3b322b",
            transition: "background-color 0.1s ease, color 0.1s ease",
            "&:active": {
                backgroundColor: state.isSelected ? "#fd6100" : "#e2cbb5",
            },
        }),
        noOptionsMessage: (base) => ({
            ...base,
            color: "#8b7d75",
            fontSize: "13px",
            fontWeight: 500,
            backgroundColor: "#fffbf7",
        }),
    };
}

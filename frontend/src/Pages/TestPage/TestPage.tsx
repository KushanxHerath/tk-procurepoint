import { useEffect, useState } from "react";
import { useItemStore } from "../../stores/itemStore";
import type { Item } from "../../types/types";
import "./TestPage.css";
import Select from "react-select";
import DateRangePicker, {
    ALL_TIME,
    formatISODate,
    type DateRangeValue,
} from "../../Components/DateRangePicker/DateRangePicker";

function TestPage() {
    const [range, setRange] = useState<DateRangeValue>(ALL_TIME);

    // 2. onChange only fires when the user applies a different value,
    //    so this effect runs exactly when the data should be re-fetched.
    useEffect(() => {
        const params = new URLSearchParams();

        if (range.type !== "all") {
            // 'single' and 'range' both have start and end (equal for a single date).
            params.set("from", formatISODate(range.start!)); // e.g. 2026-06-03
            params.set("to", formatISODate(range.end!)); // e.g. 2026-06-10
        }

        fetch(`/api/orders?${params.toString()}`)
            .then((res) => res.json())
            .then((data) => console.log(data));
    }, [range]);

    // 3. Pass value + onChange. That's the whole API.
    return <DateRangePicker value={range} onChange={setRange} />;
}

export default TestPage;

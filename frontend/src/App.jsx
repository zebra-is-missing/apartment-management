import { useState } from "react";

import FeeList from "./features/fees/pages/FeeList";
import ApartmentFeeList from "./features/fees/pages/ApartmentFeeList";

function App() {
  const [page, setPage] = useState("apartmentFees");

  return (
    <div style={{ padding: "20px" }}>
      <nav
        style={{
          display: "flex",
          gap: "12px",
          marginBottom: "24px",
        }}
      >
        <button
          type="button"
          onClick={() => setPage("fees")}
          disabled={page === "fees"}
        >
          Quản lý loại phí
        </button>

        <button
          type="button"
          onClick={() => setPage("apartmentFees")}
          disabled={page === "apartmentFees"}
        >
          Quản lý khoản thu
        </button>
      </nav>

      {page === "fees" ? (
        <FeeList />
      ) : (
        <ApartmentFeeList />
      )}
    </div>
  );
}

export default App;

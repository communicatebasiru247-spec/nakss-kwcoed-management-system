import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";

export default function SupabaseTest() {
  const [status, setStatus] = useState("Checking connection...");

  useEffect(() => {
    async function testConnection() {
      try {
        const { error } = await supabase.auth.getSession();

        if (error) {
          setStatus("Connection failed: " + error.message);
        } else {
          setStatus("Supabase connection successful!");
        }
      } catch (err) {
        setStatus("Error: " + err.message);
      }
    }

    testConnection();
  }, []);

  return (
    <div style={{
      padding: "30px",
      textAlign: "center",
      fontFamily: "Arial"
    }}>
      <h2>NAKSS KWCOED System</h2>
      <p>{status}</p>
    </div>
  );
}

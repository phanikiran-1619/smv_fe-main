import React from "react";
import Mappage from "@/components/Maprequest/Mapcomponent";
import { NavigationBar } from "@/components/navigation-bar";
// import TripForm from "@/components/Maprequest/TripForm";

export default function MapRequestPage() {
  return (
    <main className="min-h-screen relative">
      <NavigationBar />
      <div className="relative">
        <Mappage />
      </div>
    </main>
  );
}

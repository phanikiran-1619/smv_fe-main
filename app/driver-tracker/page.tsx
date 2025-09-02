import { NavigationBar } from "@/components/navigation-bar";
import { DriverTracker } from "@/components/driver-tracker";

export default function DriverTrackerPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-700">
      <NavigationBar />
      <div className="container mx-auto px-4 py-12">
        <DriverTracker />
      </div>
    </main>
  );
}
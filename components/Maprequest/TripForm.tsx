"use client";

import React, { useState } from "react";

export default function TripForm() {
  const [selectedRoute, setSelectedRoute] = useState<string>("");

  const handleRouteChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedRoute(event.target.value);
  };

  return (
    <div className="bg-white shadow-lg rounded-xl p-4 absolute top-4 left-4 z-50 w-72">
      {/* Profile Section */}
      <div className="flex items-center">
        <img
          src="assets/boy.jpg"
          alt="Profile"
          className="w-12 h-12 rounded-full mr-4"
        />
        <div>
          <h3 className="font-semibold text-lg text-gray-800">John Doe</h3>
          <p className="text-sm text-gray-500">New York, 10:30 AM</p>
        </div>
      </div>
      <hr className="my-3" />
      {/* Dropdown Section */}
      <div>
        <label
          htmlFor="route-select"
          className="block font-medium text-gray-700 mb-2"
        >
          Select Route:
        </label>
        <select
          id="route-select"
          className="w-full border border-gray-300 rounded-md p-2 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-400"
          value={selectedRoute}
          onChange={handleRouteChange}
        >
          <option value="" disabled>
            Choose a route
          </option>
          <option value="sub-route1">Sub-route 1</option>
          <option value="sub-route2">Sub-route 2</option>
          <option value="sub-route3">Sub-route 3</option>
        </select>
        {selectedRoute && (
          <p className="mt-2 text-sm text-gray-600">
            Selected Route: <span className="font-medium">{selectedRoute}</span>
          </p>
        )}
      </div>
    </div>
  );
}

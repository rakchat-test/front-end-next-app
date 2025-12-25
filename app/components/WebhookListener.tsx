"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { RealtimePostgresChangesPayload } from "@supabase/supabase-js";

interface IEvent {
  id: string;
  data: any;
  timestamp: string;
  eventType: string;
}

const MAX_EVENTS = 50;
const TABLE_NAME = "notifications";

export default function WebhookListener() {
  const [events, setEvents] = useState<IEvent[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const channel = supabase
      .channel("webhook-events")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: TABLE_NAME },
        handleEvent
      )
      .subscribe((status) => {
        setIsConnected(status === "SUBSCRIBED");
      });

    return () => {
      supabase.removeChannel(channel);
      setIsConnected(false);
    };
  }, []);

  const handleEvent = (payload: RealtimePostgresChangesPayload<any>) => {
    const newEvent: IEvent = {
      id: `${Date.now()}-${Math.random()}`,
      data: payload.new || payload.old,
      timestamp: new Date().toISOString(),
      eventType: payload.eventType,
    };

    setEvents((prev) => [newEvent, ...prev].slice(0, MAX_EVENTS));
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-4">
        <h1 className="text-2xl font-bold mb-2">Webhook Events</h1>
        <div className="flex items-center gap-2">
          <div
            className={`w-3 h-3 rounded-full ${
              isConnected ? "bg-green-500" : "bg-red-500"
            }`}
          />
          <span className="text-sm text-gray-600">
            {isConnected ? "Connected" : "Disconnected"}
          </span>
        </div>
      </div>

      {events.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <p>Waiting for events...</p>
        </div>
      ) : (
        <div className="space-y-4">
          {events.map((event) => (
            <div
              key={event.id}
              className="border border-gray-200 rounded-lg p-4 bg-white shadow-sm"
            >
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs text-gray-500">
                  {new Date(event.timestamp).toLocaleString("th-TH")}
                </span>
                <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                  {event.eventType}
                </span>
              </div>
              <pre className="bg-gray-50 p-3 rounded text-sm overflow-x-auto text-black">
                {JSON.stringify(event.data, null, 2)}
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

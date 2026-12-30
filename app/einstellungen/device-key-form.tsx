"use client";
import { useActionState } from "react";
import { createDeviceKey } from "../actions";

export function DeviceKeyForm() {
  const [state, action, pending] = useActionState(createDeviceKey, {});
  return (
    <form action={action} className="stack">
      <label>
        Name des Geräts
        <input name="label" placeholder="Home Assistant" required maxLength={50} />
      </label>
      <button disabled={pending}>Schlüssel anlegen</button>
      <div role="status">
        {state.error && <p className="alert">{state.error}</p>}
        {state.key && (
          <>
            <p>Kopier den Schlüssel jetzt, er wird nur dieses eine Mal gezeigt:</p>
            <p><code>{state.key}</code></p>
          </>
        )}
      </div>
    </form>
  );
}

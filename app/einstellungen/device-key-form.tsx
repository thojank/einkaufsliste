"use client";
import { useActionState } from "react";
import { createDeviceKey } from "../actions";
import { Button, CopyField, Field, Input } from "../vianne";

export function DeviceKeyForm() {
  const [state, action, pending] = useActionState(createDeviceKey, {});
  return (
    <form action={action} className="stack">
      <Field label="Name des Geräts" error={state.error}>
        <Input name="label" placeholder="Home Assistant" required maxLength={50} />
      </Field>
      <div><Button type="submit" disabled={pending}>Schlüssel anlegen</Button></div>
      <div role="status">
        {state.key && (
          <Field label="Neuer Schlüssel" help="Kopier ihn jetzt, er wird nur dieses eine Mal gezeigt.">
            <CopyField value={state.key} />
          </Field>
        )}
      </div>
    </form>
  );
}

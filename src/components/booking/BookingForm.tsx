"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import {
  MAX_DAYS_AHEAD,
  addDays,
  bookingInputSchema,
  fieldErrors,
  formatDate,
  formatDuration,
  formatPrice,
  isValidDate,
  weekday,
  type Booking,
  type BookingField,
  type Service,
} from "@/lib/booking";

type Values = Record<BookingField, string>;
type Errors = Partial<Record<BookingField, string>>;
type SlotResult = { key: string; times: string[] } | { key: string; error: true };

const SLOT_TAKEN = "That time was just booked by someone else. Choose another time.";

const FIELD_ORDER: BookingField[] = ["customerName", "customerEmail", "serviceId", "date", "time", "notes"];

const INPUT =
  "mt-1 h-11 w-full rounded-sm border border-border-strong bg-surface px-3 text-base placeholder:text-ink-muted aria-invalid:border-danger-600 disabled:bg-canvas disabled:text-ink-muted";

export function BookingForm({
  services,
  today,
  initialServiceId = "",
}: {
  services: Service[];
  today: string;
  initialServiceId?: string;
}) {
  const validInitialService = services.some((s) => s.id === initialServiceId) ? initialServiceId : "";
  const empty: Values = {
    customerName: "",
    customerEmail: "",
    serviceId: validInitialService,
    date: "",
    time: "",
    notes: "",
  };
  const [values, setValues] = useState<Values>(empty);
  const [appliedServiceParam, setAppliedServiceParam] = useState(validInitialService);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [created, setCreated] = useState<Booking | null>(null);
  const [slots, setSlots] = useState<SlotResult | null>(null);
  const [slotRefresh, setSlotRefresh] = useState(0);

  const idBase = useId();
  const ids = Object.fromEntries(FIELD_ORDER.map((f) => [f, `${idBase}-${f}`])) as Record<BookingField, string>;
  const fieldRefs = useRef<Partial<Record<BookingField, HTMLElement | null>>>({});
  const confirmationRef = useRef<HTMLHeadingElement>(null);
  const focusTimeAfterRefresh = useRef(false);

  // The page can be revisited with a different ?service= while React keeps this form mounted.
  // Follow the new service and clear the time that belonged to the old one (adjusting state
  // during render, as the React docs advise, so no stale service can be submitted).
  if (appliedServiceParam !== validInitialService) {
    setAppliedServiceParam(validInitialService);
    if (validInitialService) {
      setValues((v) => ({ ...v, serviceId: validInitialService, time: "" }));
      setErrors((e) => ({ ...e, serviceId: undefined, time: undefined }));
    }
  }

  const service = services.find((s) => s.id === values.serviceId);
  const sunday = isValidDate(values.date) && weekday(values.date) === 0;
  const canLoadTimes = values.serviceId !== "" && isValidDate(values.date) && !sunday;
  const slotKey = canLoadTimes ? `${values.serviceId}|${values.date}|${slotRefresh}` : "";
  const slotsForKey = slots && slots.key === slotKey ? slots : null;
  const loadingTimes = canLoadTimes && slotsForKey === null;
  const times = slotsForKey && "times" in slotsForKey ? slotsForKey.times : [];

  // Load the free times whenever the service or date changes.
  useEffect(() => {
    if (!slotKey) return;
    const [serviceId, date] = slotKey.split("|");
    const controller = new AbortController();
    fetch(`/api/slots?serviceId=${encodeURIComponent(serviceId)}&date=${encodeURIComponent(date)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        const body = (await res.json()) as { times: string[] };
        setSlots({ key: slotKey, times: body.times });
      })
      .catch(() => {
        if (!controller.signal.aborted) setSlots({ key: slotKey, error: true });
      });
    return () => controller.abort();
  }, [slotKey]);

  // After a slot conflict, move focus once the fresh times have arrived and the select is enabled.
  // If nothing is left that day, the date field is the next useful place.
  useEffect(() => {
    if (!focusTimeAfterRefresh.current || !slotsForKey) return;
    focusTimeAfterRefresh.current = false;
    const hasTimes = "times" in slotsForKey && slotsForKey.times.length > 0;
    (hasTimes ? fieldRefs.current.time : fieldRefs.current.date)?.focus();
  }, [slotsForKey]);

  function set(field: BookingField, value: string) {
    setValues((v) => ({ ...v, [field]: value, ...(field === "serviceId" || field === "date" ? { time: "" } : {}) }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
    if (field === "time") setServerError((m) => (m === SLOT_TAKEN ? null : m));
  }

  function focusFirstError(errs: Errors) {
    const first = FIELD_ORDER.find((f) => errs[f]);
    if (first) fieldRefs.current[first]?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setServerError(null);

    const parsed = bookingInputSchema(today).safeParse(values);
    if (!parsed.success) {
      const errs = fieldErrors(parsed.error);
      flushSync(() => setErrors(errs));
      focusFirstError(errs);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if (res.status === 201) {
        const body = (await res.json()) as { booking: Booking };
        flushSync(() => setCreated(body.booking));
        confirmationRef.current?.focus();
        return;
      }
      if (res.status === 409) {
        // The alert announces the conflict straight away; focus follows when the new times load.
        focusTimeAfterRefresh.current = true;
        setErrors({ time: SLOT_TAKEN });
        setServerError(SLOT_TAKEN);
        setValues((v) => ({ ...v, time: "" }));
        setSlotRefresh((n) => n + 1);
        return;
      }
      if (res.status === 400 || res.status === 404) {
        const body = (await res.json()) as { errors?: Errors };
        if (body.errors && Object.keys(body.errors).length > 0) {
          const errs = body.errors;
          flushSync(() => setErrors(errs));
          focusFirstError(errs);
          return;
        }
      }
      setServerError("We couldn’t save the booking. Please try again.");
    } catch {
      setServerError("We couldn’t reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (services.length === 0) {
    return (
      <p className="rounded-md bg-warning-50 p-4 text-warning-700">
        No services are available to book yet. Ask an admin to add one.
      </p>
    );
  }

  if (created) {
    const bookedService = services.find((s) => s.id === created.serviceId);
    return (
      <div className="rounded-lg border border-success-700/30 bg-success-50 p-6">
        <h2 ref={confirmationRef} tabIndex={-1} className="text-xl font-semibold text-success-700">
          Booking received
        </h2>
        <p className="mt-1 text-ink">Reference {created.id}. It’s pending until a member of staff confirms it.</p>
        <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
          <dt className="text-ink-muted">Service</dt>
          <dd className="font-medium">{bookedService?.name ?? created.serviceId}</dd>
          <dt className="text-ink-muted">When</dt>
          <dd className="font-medium">
            {formatDate(created.date)} at {created.time}
          </dd>
          <dt className="text-ink-muted">Customer</dt>
          <dd className="font-medium break-words">
            {created.customerName} ({created.customerEmail})
          </dd>
        </dl>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/bookings"
            className="inline-flex h-11 items-center justify-center rounded-sm bg-brand-600 px-5 font-medium text-white hover:bg-brand-700"
          >
            View all bookings
          </Link>
          <button
            type="button"
            onClick={() => {
              setCreated(null);
              setValues({ ...empty, serviceId: "" });
              setErrors({});
            }}
            className="inline-flex h-11 items-center justify-center rounded-sm border border-brand-600 px-5 font-medium text-brand-600 hover:bg-brand-50"
          >
            Make another booking
          </button>
        </div>
      </div>
    );
  }

  const describedBy = (f: BookingField, hint?: string) =>
    [hint, errors[f] ? `${ids[f]}-error` : undefined].filter(Boolean).join(" ") || undefined;
  const errorText = (f: BookingField) =>
    errors[f] ? (
      <p id={`${ids[f]}-error`} className="mt-1 text-sm text-danger-600">
        {errors[f]}
      </p>
    ) : null;

  let timeHint = "Choose a service and date first.";
  if (sunday) timeHint = "We’re closed on Sundays. Choose another day.";
  else if (loadingTimes) timeHint = "Loading available times…";
  else if (slotsForKey && "error" in slotsForKey) timeHint = "Times couldn’t be loaded.";
  else if (canLoadTimes && times.length === 0) timeHint = "No times left on this date. Try another day.";
  else if (canLoadTimes) timeHint = `${times.length} ${times.length === 1 ? "time" : "times"} available.`;

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={submitting} className="space-y-6">
      {serverError && (
        <div role="alert" className="rounded-md border border-danger-600/30 bg-danger-50 p-4 text-danger-600">
          {serverError}
        </div>
      )}

      <fieldset className="space-y-4 rounded-lg border border-border bg-surface p-4 sm:p-6">
        <legend className="px-1 text-lg font-semibold">Customer</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={ids.customerName} className="block text-sm font-medium">
              Full name
            </label>
            <input
              id={ids.customerName}
              ref={(el) => {
                fieldRefs.current.customerName = el;
              }}
              autoComplete="name"
              value={values.customerName}
              onChange={(e) => set("customerName", e.target.value)}
              aria-invalid={!!errors.customerName}
              aria-describedby={describedBy("customerName")}
              className={INPUT}
            />
            {errorText("customerName")}
          </div>
          <div>
            <label htmlFor={ids.customerEmail} className="block text-sm font-medium">
              Email
            </label>
            <input
              id={ids.customerEmail}
              ref={(el) => {
                fieldRefs.current.customerEmail = el;
              }}
              type="email"
              autoComplete="email"
              inputMode="email"
              value={values.customerEmail}
              onChange={(e) => set("customerEmail", e.target.value)}
              aria-invalid={!!errors.customerEmail}
              aria-describedby={describedBy("customerEmail")}
              className={INPUT}
            />
            {errorText("customerEmail")}
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-4 rounded-lg border border-border bg-surface p-4 sm:p-6">
        <legend className="px-1 text-lg font-semibold">Appointment</legend>
        <div>
          <label htmlFor={ids.serviceId} className="block text-sm font-medium">
            Service
          </label>
          <select
            id={ids.serviceId}
            ref={(el) => {
              fieldRefs.current.serviceId = el;
            }}
            value={values.serviceId}
            onChange={(e) => set("serviceId", e.target.value)}
            aria-invalid={!!errors.serviceId}
            aria-describedby={describedBy("serviceId")}
            className={INPUT}
          >
            <option value="">Choose a service</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({formatPrice(s.pricePence)}, {formatDuration(s.durationMin)})
              </option>
            ))}
          </select>
          {errorText("serviceId")}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={ids.date} className="block text-sm font-medium">
              Date
            </label>
            <input
              id={ids.date}
              ref={(el) => {
                fieldRefs.current.date = el;
              }}
              type="date"
              min={today}
              max={addDays(today, MAX_DAYS_AHEAD)}
              value={values.date}
              onChange={(e) => set("date", e.target.value)}
              aria-invalid={!!errors.date}
              aria-describedby={describedBy("date", `${ids.date}-hint`)}
              className={INPUT}
            />
            <p id={`${ids.date}-hint`} className="mt-1 text-sm text-ink-muted">
              Monday to Saturday, up to {MAX_DAYS_AHEAD} days ahead.
            </p>
            {errorText("date")}
          </div>
          <div>
            <label htmlFor={ids.time} className="block text-sm font-medium">
              Time
            </label>
            <select
              id={ids.time}
              ref={(el) => {
                fieldRefs.current.time = el;
              }}
              value={values.time}
              onChange={(e) => set("time", e.target.value)}
              disabled={!canLoadTimes || loadingTimes || times.length === 0}
              aria-invalid={!!errors.time}
              aria-describedby={describedBy("time", `${ids.time}-hint`)}
              className={INPUT}
            >
              <option value="">{loadingTimes ? "Loading…" : "Choose a time"}</option>
              {times.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <p id={`${ids.time}-hint`} aria-live="polite" className="mt-1 text-sm text-ink-muted">
              {timeHint}
              {slotsForKey && "error" in slotsForKey && (
                <>
                  {" "}
                  <button
                    type="button"
                    onClick={() => setSlotRefresh((n) => n + 1)}
                    className="font-medium text-brand-600 underline"
                  >
                    Try again
                  </button>
                </>
              )}
            </p>
            {errorText("time")}
          </div>
        </div>

        <div>
          <label htmlFor={ids.notes} className="block text-sm font-medium">
            Notes <span className="font-normal text-ink-muted">(optional)</span>
          </label>
          <textarea
            id={ids.notes}
            ref={(el) => {
              fieldRefs.current.notes = el;
            }}
            rows={3}
            value={values.notes}
            onChange={(e) => set("notes", e.target.value)}
            aria-invalid={!!errors.notes}
            aria-describedby={describedBy("notes")}
            className={`${INPUT} h-auto py-2`}
          />
          {errorText("notes")}
        </div>

        {service && (
          <p className="rounded-md bg-brand-50 p-3 text-sm">
            <span className="font-medium">{service.name}</span>: {formatPrice(service.pricePence)},{" "}
            {formatDuration(service.durationMin)}. {service.description}
          </p>
        )}
      </fieldset>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link
          href="/bookings"
          className="inline-flex h-11 items-center justify-center rounded-sm px-5 font-medium text-ink-muted hover:bg-canvas hover:text-ink"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={submitting}
          className="h-11 rounded-sm bg-brand-600 px-6 font-medium text-white hover:bg-brand-700 disabled:opacity-70"
        >
          {submitting ? "Saving booking…" : "Book appointment"}
        </button>
      </div>
    </form>
  );
}

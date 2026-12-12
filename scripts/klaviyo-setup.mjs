/*
 * One-time Klaviyo setup for the website's lead texts (see src/lib/server/klaviyo.ts).
 *
 *   node --env-file=.env.local scripts/klaviyo-setup.mjs          builds both flows as drafts
 *   node --env-file=.env.local scripts/klaviyo-setup.mjs --live   builds them switched on
 *
 * It makes sure the two metrics the site sends exist, opts the owner's number in to texts, and
 * creates two flows (skipping any that already exist by name):
 *
 *   1. "Website lead: follow-up texts"  Requested Quote → text 1 → 2 days, no reply → text 2
 *                                       → 2 days, no reply → text 3
 *   2. "Website lead: text the owner"   New Website Lead → one text with everything submitted
 *
 * Needs KLAVIYO_PRIVATE_API_KEY with write access to Events, Profiles, Subscriptions, Lists and
 * Flows, and read access to Metrics. Safe to run again.
 */

const KEY = process.env.KLAVIYO_PRIVATE_API_KEY;
if (!KEY) {
  console.error("KLAVIYO_PRIVATE_API_KEY isn't set. Add it to .env.local, then run this again.");
  process.exit(1);
}

const LIVE = process.argv.includes("--live");
const STATUS = LIVE ? "live" : "draft";
const OWNER_PHONE = process.env.KLAVIYO_ALERT_PHONE;
if (!OWNER_PHONE) {
  console.error("KLAVIYO_ALERT_PHONE isn't set. Add the number that gets new-lead texts (+1XXXXXXXXXX) to .env.local, then run this again.");
  process.exit(1);
}
/** The number customers are told to call or text in the first message. */
const REPLY_PHONE = process.env.KLAVIYO_REPLY_PHONE || "(702) 527-8565";
/** "See us in action" link in the first message. The line is left out while this is empty. */
const VIDEO_LINK = process.env.KLAVIYO_VIDEO_LINK || "";

const QUOTE_METRIC = "Requested Quote";
const ALERT_METRIC = "New Website Lead";
/** Klaviyo's own metric for a text the customer sent us (a reply). */
const REPLY_METRIC = "Sent Text Message";

const NAME = "{{ first_name|default:'there' }}";
const TEXT_1 = [
  `Hey ${NAME}, this is Quan with Movers and Junk Removal.`,
  "Following up on your request for a quote.",
  `Call or text me at ${REPLY_PHONE} and I'll get you a flat rate and lock in your move date.`,
  VIDEO_LINK ? `See us in action: ${VIDEO_LINK}` : null,
  "Msg frequency varies. Msg & data rates may apply. Reply HELP for help, STOP to opt out.",
]
  .filter(Boolean)
  .join("\n");
const TEXT_2 = `Hey ${NAME}, it's Quan with Movers and Junk Removal. I just need a little more info to finish your quote and hold your date. Would you rather text or do a quick phone call?\nReply STOP to opt out.`;
const TEXT_3 = `Hey ${NAME}, Quan with Movers and Junk Removal here. What day are you looking to move? I'll check our schedule and hold a spot for you.\nReply STOP to opt out.`;
const OWNER_TEXT = "New website lead, follow up now: {{ event.name }} {{ event.phone }}\n{{ event.summary }}";

const API = "https://a.klaviyo.com/api";
const HEADERS = {
  Authorization: `Klaviyo-API-Key ${KEY}`,
  revision: "2026-10-15",
  accept: "application/vnd.api+json",
  "content-type": "application/vnd.api+json",
};

async function api(method, path, body) {
  const res = await fetch(path.startsWith("http") ? path : `${API}${path}`, {
    method,
    headers: HEADERS,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}\n${text.slice(0, 1500)}`);
  return text ? JSON.parse(text) : null;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Every metric in the account, by name. */
async function metricIds() {
  const ids = new Map();
  for (let url = "/metrics"; url; ) {
    const page = await api("GET", url);
    for (const m of page.data) if (!ids.has(m.attributes.name)) ids.set(m.attributes.name, m.id);
    url = page.links?.next ?? null;
  }
  return ids;
}

/** A metric exists once one event has used its name. `backfill` records it without starting any flow. */
const seedMetric = (name) =>
  api("POST", "/events", {
    data: {
      type: "event",
      attributes: {
        metric: { data: { type: "metric", attributes: { name } } },
        profile: { data: { type: "profile", attributes: { phone_number: OWNER_PHONE } } },
        properties: { setup: true },
        unique_id: `setup-${name}`,
        backfill: true,
      },
    },
  });

/** The owner agreed to get these texts; Klaviyo won't text a number without a recorded opt-in. */
const subscribeOwner = () =>
  api("POST", "/profile-subscription-bulk-create-jobs", {
    data: {
      type: "profile-subscription-bulk-create-job",
      attributes: {
        custom_source: "Owner lead alerts",
        profiles: {
          data: [
            {
              type: "profile",
              attributes: { phone_number: OWNER_PHONE, subscriptions: { sms: { marketing: { consent: "SUBSCRIBED" } } } },
            },
          ],
        },
      },
      ...(process.env.KLAVIYO_SMS_LIST_ID
        ? { relationships: { list: { data: { type: "list", id: process.env.KLAVIYO_SMS_LIST_ID } } } }
        : {}),
    },
  });

async function flowExists(name) {
  const page = await api("GET", `/flows?filter=${encodeURIComponent(`equals(name,"${name}")`)}`);
  return page.data.length > 0;
}

/** The texts already name the business and carry their own STOP line, so Klaviyo adds nothing. */
const sms = (id, body, next, { quietHours = true } = {}) => ({
  temporary_id: id,
  type: "send-sms",
  links: { next },
  data: {
    status: STATUS,
    message: {
      name: id,
      body,
      add_org_prefix: false,
      add_opt_out_language: false,
      add_info_link: false,
      shorten_links: false,
      include_contact_card: false,
      // Smart sending skips a text if the person got another one recently; these must always go.
      smart_sending_enabled: false,
      sms_quiet_hours_enabled: quietHours,
    },
  },
});

const wait = (id, days, next) => ({ temporary_id: id, type: "time-delay", links: { next }, data: { unit: "days", value: days } });

/** Goes on only if the customer hasn't texted back since the flow started. */
const ifNoReply = (id, replyMetricId, next) => ({
  temporary_id: id,
  type: "conditional-split",
  links: { next_if_true: next, next_if_false: null },
  data: {
    profile_filter: {
      condition_groups: [
        {
          conditions: [
            {
              type: "profile-metric",
              metric_id: replyMetricId,
              measurement: "count",
              measurement_filter: { type: "numeric", operator: "equals", value: 0 },
              timeframe_filter: { type: "date", operator: "flow-start" },
            },
          ],
        },
      ],
    },
  },
});

const createFlow = (name, metricId, actions, reentry) =>
  api("POST", "/flows", {
    data: {
      type: "flow",
      attributes: {
        name,
        definition: {
          triggers: [{ type: "metric", id: metricId }],
          entry_action_id: actions[0].temporary_id,
          actions,
          ...(reentry ? { reentry_criteria: reentry } : {}),
        },
      },
    },
  });

async function main() {
  let ids = await metricIds();
  for (const name of [QUOTE_METRIC, ALERT_METRIC]) {
    if (!ids.has(name)) {
      await seedMetric(name);
      console.log(`Created the "${name}" metric.`);
    }
  }
  for (let i = 0; i < 10 && !(ids.has(QUOTE_METRIC) && ids.has(ALERT_METRIC)); i++) {
    await sleep(3000);
    ids = await metricIds();
  }
  if (!ids.has(QUOTE_METRIC) || !ids.has(ALERT_METRIC)) {
    throw new Error("Klaviyo hasn't finished creating the metrics yet. Wait a minute and run this again.");
  }

  try {
    await subscribeOwner();
    console.log(`Opted ${OWNER_PHONE} in to texts.`);
  } catch (err) {
    console.error(`Couldn't opt ${OWNER_PHONE} in to texts. Is SMS set up in this Klaviyo account?\n${err.message}`);
  }

  const followUp = "Website lead: follow-up texts";
  if (await flowExists(followUp)) console.log(`"${followUp}" already exists, left as it is.`);
  else {
    const reply = ids.get(REPLY_METRIC);
    if (!reply) {
      console.warn(
        `No "${REPLY_METRIC}" metric in this account, so texts 2 and 3 can't check for a reply and would go to everyone. ` +
          "Building text 1 only. Set up SMS in Klaviyo, delete this flow, then run this again.",
      );
    }
    const actions = reply
      ? [
          sms("text-1", TEXT_1, "wait-1"),
          wait("wait-1", 2, "check-1"),
          ifNoReply("check-1", reply, "text-2"),
          sms("text-2", TEXT_2, "wait-2"),
          wait("wait-2", 2, "check-2"),
          ifNoReply("check-2", reply, "text-3"),
          sms("text-3", TEXT_3, null),
        ]
      : [sms("text-1", TEXT_1, null)];
    await createFlow(followUp, ids.get(QUOTE_METRIC), actions);
    console.log(`Created "${followUp}" (${STATUS}).`);
  }

  const alert = "Website lead: text the owner";
  if (await flowExists(alert)) console.log(`"${alert}" already exists, left as it is.`);
  else {
    // The owner's profile enters this flow for every lead, so it must be allowed back in each time.
    await createFlow(alert, ids.get(ALERT_METRIC), [sms("owner-text", OWNER_TEXT, null, { quietHours: false })], {
      unit: "alltime",
      duration: 0,
    });
    console.log(`Created "${alert}" (${STATUS}).`);
  }

  if (!VIDEO_LINK) console.log('No KLAVIYO_VIDEO_LINK set: text 1 was built without the "See us in action" line.');
  if (!LIVE) console.log("Both flows are drafts. Check them in Klaviyo → Flows, then switch each text to Live (or run again with --live after deleting them).");
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});

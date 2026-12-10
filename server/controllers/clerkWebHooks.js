import User from "../models/User.js";
import { Webhook } from "svix";

const clerkWebHooks = async (req, res) => {
  try {
    const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return res
        .status(500)
        .json({ success: false, message: "Clerk webhook secret is not configured" });
    }

    const svixId = req.headers["svix-id"];
    const svixTimestamp = req.headers["svix-timestamp"];
    const svixSignature = req.headers["svix-signature"];

    if (!svixId || !svixTimestamp || !svixSignature) {
      return res
        .status(400)
        .json({ success: false, message: "Missing Svix verification headers" });
    }

    const rawPayload = Buffer.isBuffer(req.body)
      ? req.body.toString("utf8")
      : typeof req.body === "string"
        ? req.body
        : JSON.stringify(req.body);

    const whook = new Webhook(webhookSecret);
    let event;
    try {
      event = whook.verify(rawPayload, {
        "svix-id": svixId,
        "svix-timestamp": svixTimestamp,
        "svix-signature": svixSignature,
      });
    } catch (verifyError) {
      console.error("Clerk webhook verification failed:", verifyError.message);
      return res
        .status(400)
        .json({ success: false, message: "Invalid webhook signature" });
    }

    const { data, type } = event;
    if (!data?.id) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid webhook payload" });
    }

    switch (type) {
      case "user.created":
      case "user.updated": {
        const email =
          data.email_addresses?.[0]?.email_address ||
          `${data.id}@clerk.local`;
        const fullName = [data.first_name, data.last_name]
          .filter(Boolean)
          .join(" ")
          .trim();
        const username =
          fullName ||
          data.username ||
          email.split("@")[0] ||
          "StayAI Guest";
        const image = data.image_url || data.profile_image_url || "";

        await User.findByIdAndUpdate(
          data.id,
          {
            $set: { email, username, image },
            $setOnInsert: {
              _id: data.id,
              role: "user",
              recentSearchedCities: [],
              favorites: [],
              isDemo: false,
            },
          },
          { upsert: true, new: true }
        );
        break;
      }

      case "user.deleted": {
        await User.findByIdAndDelete(data.id);
        break;
      }

      default:
        break;
    }

    return res.status(200).json({ success: true, message: "Webhook received" });
  } catch (error) {
    console.error("Clerk webhook handler error:", error.message);
    return res
      .status(500)
      .json({ success: false, message: "Webhook processing failed" });
  }
};

export default clerkWebHooks;

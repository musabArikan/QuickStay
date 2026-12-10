import { useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { assets, cities } from "../assets/assets";
import apiClient, { extractErrorMessage } from "../api/client";
import { setOwnerRoleLocal, setShowHotelReg } from "../store/authSlice";
import ModalDialog from "./ModalDialog";

const HotelReg = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [contact, setContact] = useState("");
  const [city, setCity] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleClose = () => dispatch(setShowHotelReg(false));

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await apiClient.post("/api/hotels", {
        name: name.trim(),
        contact: contact.trim(),
        address: address.trim(),
        city,
      });

      if (data.success) {
        toast.success(data.message || "Hotel registered successfully");
        dispatch(setOwnerRoleLocal(true));
        dispatch(setShowHotelReg(false));
        navigate("/owner");
      } else {
        toast.error(data.message || "Registration failed");
      }
    } catch (error) {
      toast.error(extractErrorMessage(error, "Unable to register hotel"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open
      onClose={handleClose}
      title="Register Your Property"
      subtitle="Join StayAI to manage rooms, live availability, and revenue insights."
      maxWidthClass="max-w-3xl"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        <div className="hidden md:block rounded-xl overflow-hidden bg-slate-100">
          <img
            src={assets.regImage}
            alt="StayAI partner resort"
            fetchPriority="low"
            className="w-full h-full object-cover"
          />
        </div>

        <form onSubmit={onSubmitHandler} className="space-y-4">
          <div>
            <label
              htmlFor="hotel-reg-name"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1"
            >
              Hotel Name
            </label>
            <input
              id="hotel-reg-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Galata Harbour Suites"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="hotel-reg-contact"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1"
            >
              Phone / Contact
            </label>
            <input
              id="hotel-reg-contact"
              type="text"
              required
              minLength={5}
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="+90 212 555 0100"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="hotel-reg-address"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1"
            >
              Street Address
            </label>
            <input
              id="hotel-reg-address"
              type="text"
              required
              minLength={4}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street, district, postal code"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="hotel-reg-city"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1"
            >
              City
            </label>
            <select
              id="hotel-reg-city"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none"
            >
              <option value="">Select City</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Registering..." : "Register Hotel"}
            </button>
          </div>
        </form>
      </div>
    </ModalDialog>
  );
};

export default HotelReg;

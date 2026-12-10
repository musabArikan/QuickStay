import { createContext, useCallback, useContext, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useAuth, useClerk, useUser } from "@clerk/clerk-react";
import toast from "react-hot-toast";
import apiClient, {
  CURRENCY,
  getStoredDemoToken,
  MANUAL_LOGOUT_KEY,
  registerClerkTokenProvider,
  registerDemoUnauthorizedListener,
  registerServerWakingListener,
} from "../api/client";
import {
  clearAuthSession,
  fetchCurrentUser,
  initDemoSession,
  setAuthLoading,
  setOwnerRoleLocal,
  setServerWaking,
  setShowHotelReg,
  switchDemoRole,
} from "../store/authSlice";
import { fetchRooms } from "../store/roomsSlice";
import { clearUserBookings } from "../store/bookingsSlice";

const AppContext = createContext(null);

const ClerkAuthBridge = ({ onClerkReady }) => {
  const { user, isLoaded } = useUser();
  const { getToken, signOut } = useAuth();
  const { openSignIn } = useClerk();

  useEffect(() => {
    onClerkReady({
      clerkUser: user || null,
      clerkLoaded: isLoaded,
      getClerkToken: getToken,
      openClerkSignIn: openSignIn,
      clerkSignOut: signOut,
    });
  }, [user, isLoaded, getToken, openSignIn, signOut, onClerkReady]);

  return null;
};

export const AppProvider = ({ children, hasClerk = false }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const authState = useSelector((state) => state.auth);
  const roomsState = useSelector((state) => state.rooms);

  const clerkBridgeRef = useRef({
    clerkUser: null,
    clerkLoaded: !hasClerk,
    getClerkToken: null,
    openClerkSignIn: null,
    clerkSignOut: null,
  });

  const bootstrappedRef = useRef(false);

  // Register axios listeners once
  useEffect(() => {
    registerServerWakingListener((isWaking) => {
      dispatch(setServerWaking(isWaking));
    });

    registerDemoUnauthorizedListener(() => {
      dispatch(clearAuthSession({ manual: false }));
    });

    return () => {
      registerServerWakingListener(null);
      registerDemoUnauthorizedListener(null);
    };
  }, [dispatch]);

  // Initial room catalog fetch for Home showcase & filters
  useEffect(() => {
    dispatch(fetchRooms({}));
  }, [dispatch]);

  const bootstrapSession = useCallback(async () => {
    const { clerkUser, clerkLoaded, getClerkToken } = clerkBridgeRef.current;
    if (!clerkLoaded) return;

    if (clerkUser && getClerkToken) {
      registerClerkTokenProvider(() => getClerkToken());
      await dispatch(fetchCurrentUser());
      return;
    }

    registerClerkTokenProvider(null);

    let isManualLogout = false;
    try {
      isManualLogout = localStorage.getItem(MANUAL_LOGOUT_KEY) === "true";
    } catch {
      isManualLogout = false;
    }

    if (isManualLogout) {
      dispatch(setAuthLoading(false));
      return;
    }

    const existingDemoToken = getStoredDemoToken();
    if (existingDemoToken) {
      const result = await dispatch(fetchCurrentUser());
      if (fetchCurrentUser.fulfilled.match(result)) {
        return;
      }
    }

    await dispatch(initDemoSession());
  }, [dispatch]);

  const handleClerkReady = useCallback(
    (clerkInfo) => {
      const prevUserId = clerkBridgeRef.current.clerkUser?.id || null;
      const nextUserId = clerkInfo.clerkUser?.id || null;
      const becameLoaded =
        !clerkBridgeRef.current.clerkLoaded && clerkInfo.clerkLoaded;

      clerkBridgeRef.current = clerkInfo;

      if (becameLoaded || prevUserId !== nextUserId || !bootstrappedRef.current) {
        if (clerkInfo.clerkLoaded) {
          bootstrappedRef.current = true;
          bootstrapSession();
        }
      }
    },
    [bootstrapSession]
  );

  // When Clerk is not configured at all, bootstrap demo immediately
  useEffect(() => {
    if (!hasClerk && !bootstrappedRef.current) {
      bootstrappedRef.current = true;
      bootstrapSession();
    }
  }, [hasClerk, bootstrapSession]);

  const getToken = useCallback(async () => {
    if (
      clerkBridgeRef.current.clerkUser &&
      clerkBridgeRef.current.getClerkToken
    ) {
      try {
        const clerkToken = await clerkBridgeRef.current.getClerkToken();
        if (clerkToken) return clerkToken;
      } catch {
        // fall through to demo token
      }
    }
    return getStoredDemoToken() || null;
  }, []);

  const handleSwitchDemoRole = useCallback(
    async (targetRole) => {
      try {
        if (!authState.user) {
          const started = await dispatch(initDemoSession());
          if (!initDemoSession.fulfilled.match(started)) {
            toast.error("Unable to start Demo Mode");
            return false;
          }
        }
        const res = await dispatch(switchDemoRole(targetRole));
        if (switchDemoRole.fulfilled.match(res)) {
          const nextRole = res.payload?.user?.role;
          if (nextRole === "hotelOwner") {
            toast.success("Switched to Demo Owner Panel");
            navigate("/owner");
          } else {
            toast.success("Switched to Demo Guest View");
            navigate("/");
          }
          return true;
        }
        toast.error(res.payload || "Could not switch role");
        return false;
      } catch {
        toast.error("Could not switch role");
        return false;
      }
    },
    [authState.user, dispatch, navigate]
  );

  const handleSignOut = useCallback(async () => {
    try {
      if (
        clerkBridgeRef.current.clerkUser &&
        clerkBridgeRef.current.clerkSignOut
      ) {
        await clerkBridgeRef.current.clerkSignOut();
      }
    } catch {
      // ignore
    }
    registerClerkTokenProvider(null);
    dispatch(clearAuthSession({ manual: true }));
    dispatch(clearUserBookings());
    toast.success("Signed out");
    navigate("/");
  }, [dispatch, navigate]);

  const openClerkSignIn = useCallback(() => {
    if (clerkBridgeRef.current.openClerkSignIn) {
      clerkBridgeRef.current.openClerkSignIn();
    } else {
      toast.error("Clerk is not configured; using Demo Mode instead.");
    }
  }, []);

  const startDemoMode = useCallback(async () => {
    const res = await dispatch(initDemoSession());
    if (initDemoSession.fulfilled.match(res)) {
      toast.success("Demo Guest session active");
      return true;
    }
    toast.error(res.payload || "Unable to start Demo Mode");
    return false;
  }, [dispatch]);

  // Compatibility bridge for legacy /owner pages until Step 3
  const value = {
    currency: CURRENCY,
    navigate,
    user: authState.user,
    getToken,
    isOwner: authState.role === "hotelOwner",
    isDemo: authState.isDemo,
    hasClerk,
    clerkSignedIn: Boolean(clerkBridgeRef.current.clerkUser),
    setIsOwner: (flag) => dispatch(setOwnerRoleLocal(flag)),
    axios: apiClient,
    showHotelReg: authState.showHotelReg,
    setShowHotelReg: (flag) => dispatch(setShowHotelReg(flag)),
    searchedCities: authState.recentSearchedCities,
    rooms: roomsState.showcaseItems.length > 0 ? roomsState.showcaseItems : roomsState.items,
    fetchRooms: (filters) => dispatch(fetchRooms(filters || {})),
    handleSwitchDemoRole,
    handleSignOut,
    openClerkSignIn,
    startDemoMode,
  };

  return (
    <AppContext.Provider value={value}>
      {hasClerk && <ClerkAuthBridge onClerkReady={handleClerkReady} />}
      {children}
    </AppContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within an AppProvider");
  }
  return context;
};

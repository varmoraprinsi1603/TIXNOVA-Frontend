import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";

const LOGIN_API = "https://localhost:44319/api/UserMaster/Login";

function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    UserName: "",
    Password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const savedUserName =
      localStorage.getItem("rememberedUserName");

    if (savedUserName) {
      setFormData((prev) => ({
        ...prev,
        UserName: savedUserName,
      }));

      setRememberMe(true);
    }
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setMessage("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!formData.UserName.trim()) {
      setMessage("Please enter username.");
      return;
    }

    if (!formData.Password.trim()) {
      setMessage("Please enter password.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(LOGIN_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          UserName: formData.UserName,
          Password: formData.Password,
        }),
      });

      const data = await response.json();

      console.log("Login Response:", data);

      const token = data?.token ?? data?.Token;

      if (!response.ok || !token) {
        setMessage(
          data?.message ||
            data?.Message ||
            "Invalid username or password."
        );

        return;
      }

      const userData =
        data?.data ||
        data?.Data ||
        {};

      localStorage.setItem("token", token);

      localStorage.setItem(
        "UserID",
        userData?.userID ??
          userData?.UserID ??
          ""
      );

      localStorage.setItem(
        "UserName",
        userData?.userName ??
          userData?.UserName ??
          formData.UserName
      );

      localStorage.setItem(
        "RoleName",
        userData?.roleName ??
          userData?.RoleName ??
          ""
      );

      localStorage.setItem(
        "RoleID",
        userData?.roleID ??
          userData?.RoleID ??
          ""
      );

      if (rememberMe) {
        localStorage.setItem(
          "rememberedUserName",
          formData.UserName
        );
      } else {
        localStorage.removeItem(
          "rememberedUserName"
        );
      }

      navigate("/Dashboard");
    } catch (error) {
      console.error("Login Error:", error);

      setMessage(
        "Unable to connect to server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#f6f5f8]">

{/* =====================================================
    FULL SCREEN BACKGROUND
====================================================== */}

<div className="absolute inset-0 bg-[#f6f5f8] overflow-hidden">

  {/* Soft background shapes */}
  <div className="absolute -top-32 -left-32 w-[420px] h-[420px] rounded-full bg-[#e6dff0] opacity-70 blur-[2px]" />

  <div className="absolute -bottom-40 -right-32 w-[500px] h-[500px] rounded-full bg-[#dfd6ea] opacity-65" />

  <div className="absolute top-[35%] left-[42%] w-[180px] h-[180px] rounded-full bg-[#eee7f5] opacity-55 blur-[25px]" />


  {/* =================================================
      PINTEREST STYLE CREATIVE COLLAGE
  ================================================== */}

  {/* Top-left editorial card */}
  <div
    className="
      absolute
      top-[8%]
      left-[7%]
      w-[210px]
      h-[260px]
      rotate-[-7deg]
      rounded-[24px]
      bg-white
      border
      border-[#e3dfe8]
      shadow-[0_20px_45px_rgba(72,63,82,0.10)]
      p-5
    "
  >
    <div className="h-full rounded-[18px] bg-[#f4f1f7] relative overflow-hidden">

      <div className="absolute top-7 left-6 w-16 h-16 rounded-full bg-[#483f52]" />

      <div className="absolute top-[72px] left-12 w-[100px] h-[7px] rounded-full bg-[#9d859c]" />
      <div className="absolute top-[90px] left-12 w-[70px] h-[6px] rounded-full bg-[#cfc5da]" />

      <div className="absolute bottom-8 left-6 right-6">
        <div className="text-[11px] uppercase tracking-[3px] text-[#483f52]">
          Workflow
        </div>

        <div className="mt-2 h-[2px] bg-[#483f52] w-full" />

        <div className="mt-3 flex gap-2">
          <span className="w-7 h-2 rounded-full bg-[#483f52]" />
          <span className="w-10 h-2 rounded-full bg-[#9d859c]" />
          <span className="w-5 h-2 rounded-full bg-[#d8d0e2]" />
        </div>
      </div>

    </div>
  </div>


  {/* Right tall creative poster */}
  <div
    className="
      absolute
      top-[7%]
      right-[7%]
      w-[190px] 
      h-[330px]
      rotate-[6deg]
      rounded-[28px]
      bg-[#162a45]
      shadow-[0_25px_55px_rgba(22,42,69,0.18)]
      overflow-hidden
    "
  >

    <div className="absolute top-7 left-7 text-[10px] uppercase tracking-[4px] text-[#c8bfd4]">
      Support
    </div>

    <div className="absolute top-[75px] left-7">
      <div className="w-[105px] h-[105px] rounded-full border border-[#9d859c]/60 flex items-center justify-center">
        <div className="w-[65px] h-[65px] rounded-full border-[8px] border-[#e6dff0]" />
      </div>
    </div>

    <div className="absolute bottom-8 left-7 right-7">
      <div className="text-[23px] leading-6 font-semibold text-white">
        Solve.
        <br />
        Track.
        <br />
        Close.
      </div>

      <div className="mt-4 h-[1px] bg-[#9d859c]/50" />
    </div>

  </div>


  {/* Small tilted paper */}
  <div
    className="
      absolute
      top-[46%]
      left-[7%]
      w-[145px]
      h-[170px]
      rotate-[8deg]
      rounded-[20px]
      bg-white
      border
      border-[#e3dfe8]
      shadow-[0_18px_35px_rgba(72,63,82,0.10)]
      p-5
    "
  >

    <div className="text-[9px] uppercase tracking-[3px] text-[#7c7288]">
      Service
    </div>

    <div className="mt-5 space-y-3">

      <div className="flex items-center gap-2">
        <span className="w-3 h-3 rounded-full border-2 border-[#483f52]" />
        <span className="h-2 w-16 rounded-full bg-[#e3dfe8]" />
      </div>

      <div className="flex items-center gap-2">
        <span className="w-3 h-3 rounded-full bg-[#483f52]" />
        <span className="h-2 w-20 rounded-full bg-[#e3dfe8]" />
      </div>

      <div className="flex items-center gap-2">
        <span className="w-3 h-3 rounded-full border-2 border-[#483f52]" />
        <span className="h-2 w-12 rounded-full bg-[#e3dfe8]" />
      </div>

    </div>

    <div className="absolute bottom-5 left-5 right-5 h-[3px] bg-[#483f52]" />

  </div>


  {/* Bottom-left abstract card */}
  <div
    className="
      absolute
      bottom-[9%]
      left-[16%]
      w-[190px]
      h-[130px]
      rotate-[-4deg]
      rounded-[25px]
      bg-[#ebe5f2]
      border
      border-[#dcd4e6]
      shadow-[0_18px_40px_rgba(72,63,82,0.10)]
      overflow-hidden
    "
  >

    <div className="absolute -right-8 -top-8 w-[120px] h-[120px] rounded-full border-[18px] border-[#9d859c]/50" />

    <div className="absolute bottom-6 left-6">
      <div className="text-[10px] uppercase tracking-[3px] text-[#483f52]">
        Performance
      </div>

      <div className="mt-2 flex items-end gap-2">
        <div className="w-3 h-8 rounded-t bg-[#483f52]" />
        <div className="w-3 h-12 rounded-t bg-[#5c5266]" />
        <div className="w-3 h-16 rounded-t bg-[#9d859c]" />
        <div className="w-3 h-10 rounded-t bg-[#cbbdd9]" />
      </div>
    </div>

  </div>


  {/* Bottom-right small card */}
  <div
    className="
      absolute
      bottom-[10%]
      right-[13%]
      w-[175px]
      h-[135px]
      rotate-[5deg]
      rounded-[25px]
      bg-white
      border
      border-[#e3dfe8]
      shadow-[0_18px_40px_rgba(72,63,82,0.10)]
      p-5
    "
  >

    <div className="text-[9px] uppercase tracking-[3px] text-[#7c7288]">
      Management
    </div>

    <div className="mt-5 flex items-center gap-3">

      <div className="w-10 h-10 rounded-full bg-[#f4f1f7] flex items-center justify-center">
        <div className="w-4 h-4 rounded-full bg-[#483f52]" />
      </div>

      <div>
        <div className="h-2 w-20 rounded-full bg-[#b9acc7]" />
        <div className="mt-2 h-2 w-12 rounded-full bg-[#e3dfe8]" />
      </div>

    </div>

    <div className="mt-5 flex gap-1">
      <span className="w-8 h-1.5 rounded-full bg-[#483f52]" />
      <span className="w-5 h-1.5 rounded-full bg-[#9d859c]" />
      <span className="w-10 h-1.5 rounded-full bg-[#e3dfe8]" />
    </div>

  </div>


  {/* Tiny floating design elements */}

  <div className="absolute top-[30%] left-[27%] w-3 h-3 rounded-full bg-[#483f52]" />

  <div className="absolute top-[20%] left-[48%] w-2 h-2 rounded-full bg-[#9d859c]" />

  <div className="absolute bottom-[25%] right-[31%] w-4 h-4 rounded-full border-2 border-[#9d859c]" />

  <div className="absolute top-[65%] right-[28%] w-10 h-[2px] rotate-[-25deg] bg-[#b9acc7]" />

</div>

      {/* =====================================================
          LOGIN CARD
      ====================================================== */}

      <div
        className="
          absolute
          top-1/2
          left-[35%]
          -translate-y-1/2
          w-[360px]
          sm:w-[390px]
          rounded-[28px]
          bg-white/95
          backdrop-blur-xl
          border
          border-[#e3dfe8]
          shadow-[0_25px_70px_rgba(72,63,82,0.18)]
          px-9
          py-9
        "
      >
        {/* Heading + Logo on Right Side */}
        <div className="flex items-center justify-between gap-3">
          <h1
            className="
              text-[30px]
              font-bold
              tracking-[-1px]
              text-[#111827]
            "
          >
            Login
          </h1>

          {/* LOGO */}
<div className="h-11 flex items-center justify-center shrink-0">
  <img
    src="/tixnova-icon.svg"
    alt="TIXNOVA"
    className="h-9 w-auto max-w-[110px] object-contain"
  />
</div>
        </div>

        <form
          onSubmit={handleLogin}
          className="mt-9"
        >

          {/* Username */}
          <div className="mb-7">

            <label
              className="
                block
                text-[11px]
                font-semibold
                text-[#202938]
                mb-2
              "
            >
              UserName
            </label>

            <input
              type="text"
              name="UserName"
              value={formData.UserName}
              onChange={handleChange}
              autoComplete="username"
              className="
                w-full
                h-9
                bg-transparent
                border-0
                border-b
                border-[#aeb7c3]
                outline-none
                text-[13px]
                text-[#1f2937]
                px-1
                transition
                focus:border-[#483f52]
              "
            />

          </div>

          {/* Password */}
          <div className="mb-6">

            <label
              className="
                block
                text-[11px]
                font-semibold
                text-[#202938]
                mb-2
              "
            >
              Password
            </label>

            <div className="relative">

              <input
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                name="Password"
                value={formData.Password}
                onChange={handleChange}
                autoComplete="current-password"
                className="
                  w-full
                  h-9
                  bg-transparent
                  border-0
                  border-b
                  border-[#aeb7c3]
                  outline-none
                  text-[13px]
                  text-[#1f2937]
                  px-1
                  pr-8
                  transition
                  focus:border-[#483f52]
                "
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword(
                    (prev) => !prev
                  )
                }
                className="
                  absolute
                  right-1
                  bottom-2
                  text-[#7b8796]
                  hover:text-[#483f52]
                  cursor-pointer
                "
              >
                {showPassword ? (
                  <EyeOff size={16} />
                ) : (
                  <Eye size={16} />
                )}
              </button>

            </div>

          </div>

          {/* Remember */}
          <label
            className="
              flex
              items-center
              gap-2
              cursor-pointer
              mb-6
            "
          >

            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) =>
                setRememberMe(
                  e.target.checked
                )
              }
              className="
                w-3.5
                h-3.5
                accent-[#483f52]
              "
            />

            <span
              className="
                text-[11px]
                text-[#697586]
              "
            >
              Remember me
            </span>

          </label>

          {/* Error */}
          {message && (
            <div
              className="
                mb-4
                rounded-lg
                bg-red-50
                border
                border-red-100
                px-3
                py-2
                text-[10px]
                text-red-600
              "
            >
              {message}
            </div>
          )}

          {/* Login */}
          <button
            type="submit"
            disabled={loading}
            className="
              w-full
              h-11
              rounded-full
              bg-[#483f52]
              text-white
              text-[13px]
              font-medium
              shadow-[0_7px_18px_rgba(72,63,82,0.28)]
              hover:bg-[#5c5266]
              hover:-translate-y-[1px]
              active:translate-y-0
              transition-all
              disabled:opacity-60
              disabled:cursor-not-allowed
              cursor-pointer
            "
          >
            {loading
              ? "Signing in..."
              : "Login"}
          </button>

         
        </form>

      </div>

    </div>
  );
}

export default Login;
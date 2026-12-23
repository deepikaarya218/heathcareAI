const form = document.getElementById("verifyForm");
const otpInput = document.getElementById("otp");
const message = document.getElementById("message");
const button = form.querySelector("button");

const email = sessionStorage.getItem("signupEmail");

if (!email) {
    message.textContent = "Please sign up first.";
    message.style.color = "red";
    button.disabled = true;
}

otpInput.addEventListener("input", () => {
    otpInput.value = otpInput.value.replace(/\D/g, "").slice(0, 6);
    message.textContent = "";
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const otp = otpInput.value.trim();

    if (!email || !/^\d{6}$/.test(otp)) {
        message.textContent = "Enter a valid 6-digit OTP.";
        message.style.color = "red";
        return;
    }

    button.disabled = true;
    button.textContent = "Verifying...";

    try {
        const response = await fetch(
            "http://localhost:5000/api/auth/verify-signup-otp",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({ email, otp })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Verification failed.");
        }

        message.textContent = "Email verified successfully!";
        message.style.color = "green";

        sessionStorage.removeItem("signupEmail");

        if (result.user.role === "patient") {
            window.location.href = "patient-dashboard.html";
        } else if (result.user.role === "doctor") {
            window.location.href = "doctor-dashboard.html";
        }

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "red";

    } finally {
        button.disabled = false;
        button.textContent = "Verify Email";
    }
});
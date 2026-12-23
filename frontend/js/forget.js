
const API = "http://localhost:5000/api/auth";

let userEmail = "";
let resetToken = "";

// SCREEN NAVIGATION
function showScreen(screenId) {
    document.querySelectorAll(".screen").forEach(screen => {
        screen.classList.remove("active");
    });

    document.getElementById(screenId).classList.add("active");
}

// API RESPONSE HANDLER
async function getResponse(response) {
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
}

// STEP 1: SEND OTP
document.getElementById("emailForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const email = document.getElementById("email").value.trim().toLowerCase();

    if (!email) {
        alert("Please enter your email.");
        return;
    }

    const message = document.getElementById("otpMessage");
    message.innerText = "Sending OTP...";

    try {
        const response = await fetch(`${API}/forgot-password`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email })
        });

        const data = await getResponse(response);

        userEmail = email;

        message.innerText = data.message;

        showScreen("otpScreen");

    } catch (error) {
        console.error("Forgot Password Error:", error);
        alert(error.message);
    }
});

// OTP INPUT MOVEMENT
const otpInputs = document.querySelectorAll(".otp-inputs input");

otpInputs.forEach((input, index) => {

    input.addEventListener("input", function() {
        this.value = this.value.replace(/\D/g, "").slice(0, 1);

        if (this.value && index < 5) {
            otpInputs[index + 1].focus();
        }
    });

    input.addEventListener("keydown", function(e) {
        if (e.key === "Backspace" && !this.value && index > 0) {
            otpInputs[index - 1].focus();
        }
    });

});

// STEP 2: VERIFY OTP
document.getElementById("otpForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const otp = Array.from(otpInputs)
        .map(input => input.value)
        .join("");

    const message = document.getElementById("otpMessage");

    if (otp.length !== 6) {
        message.innerText = "Please enter complete OTP.";
        return;
    }

    message.innerText = "Verifying OTP...";

    try {
        const response = await fetch(`${API}/verify-otp`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: userEmail,
                otp: otp
            })
        });

        const data = await getResponse(response);

        resetToken = data.resetToken;

        if (!resetToken) {
            throw new Error("Reset token not received.");
        }

        message.innerText = "";

        showScreen("passwordScreen");

    } catch (error) {
        console.error("OTP Verification Error:", error);
        message.innerText = error.message;
    }
});

// RESEND OTP
async function resendOTP() {
    try {
        const response = await fetch(`${API}/forgot-password`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email: userEmail })
        });

        const data = await getResponse(response);

        document.getElementById("otpMessage").innerText =
            data.message;

        otpInputs.forEach(input => input.value = "");

    } catch (error) {
        document.getElementById("otpMessage").innerText =
            error.message;
    }
}

// STEP 3: RESET PASSWORD
document.getElementById("passwordForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const password = document.getElementById("newPassword").value;

    const confirmPassword =
        document.getElementById("confirmPassword").value;

    const message = document.getElementById("passwordMessage");

    if (password.length < 8 ||
        !/[A-Za-z]/.test(password) ||
        !/[0-9]/.test(password) ||
        !/[^A-Za-z0-9]/.test(password)) {

        message.innerText =
            "Password must contain 8 characters, a letter, a number and a special character.";
        return;
    }

    if (password !== confirmPassword) {
        message.innerText = "Passwords do not match.";
        return;
    }

    if (!resetToken) {
        message.innerText = "Please verify OTP first.";
        return;
    }

    message.innerText = "Updating password...";

    try {
        const response = await fetch(`${API}/reset-password`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                resetToken,
                newPassword: password,
                confirmPassword
            })
        });

        const data = await getResponse(response);

        resetToken = "";

        message.innerText = data.message;

        showScreen("successScreen");

    } catch (error) {
        console.error("Reset Password Error:", error);
        message.innerText = error.message;
    }
});

document.querySelectorAll(".toggle-password").forEach(button => {
    button.addEventListener("click", function () {
        const input = document.getElementById(this.dataset.target);

        if (input.type === "password") {
            input.type = "text";
            this.textContent = "🙈";
        } else {
            input.type = "password";
            this.textContent = "👁";
        }
    });
});

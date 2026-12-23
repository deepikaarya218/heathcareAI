
// SCREEN NAVIGATION

function showScreen(screenId) {
    document.querySelectorAll(".screen").forEach(screen => {
        screen.classList.remove("active");
    });

    document.getElementById(screenId).classList.add("active");
}


// STEP 1: EMAIL

document.getElementById("emailForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();

    // Connect forgot-password API here

    showScreen("otpScreen");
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

document.getElementById("otpForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const otp = Array.from(otpInputs)
        .map(input => input.value)
        .join("");

    const message = document.getElementById("otpMessage");

    if (otp.length !== 6) {
        message.innerText = "Please enter complete OTP.";
        return;
    }

    // Connect verify-otp API here

    showScreen("passwordScreen");
});


// RESEND OTP

function resendOTP() {

    // Connect resend OTP API here

    document.getElementById("otpMessage").innerText =
        "OTP resend request submitted.";
}


// STEP 3: RESET PASSWORD

document.getElementById("passwordForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const password = document.getElementById("newPassword").value;

    const confirmPassword =
        document.getElementById("confirmPassword").value;

    const message = document.getElementById("passwordMessage");

    if (password.length < 8) {
        message.innerText =
            "Password must contain at least 8 characters.";
        return;
    }

    if (password !== confirmPassword) {
        message.innerText = "Passwords do not match.";
        return;
    }

    // Connect reset-password API here

    showScreen("successScreen");
});

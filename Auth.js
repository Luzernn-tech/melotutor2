<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="#090b10">
<meta name="description" content="Create your MeloTutor tutor account.">

<title>Create Account | MeloTutor</title>

<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>

<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">

<link rel="stylesheet" href="Auth.css">
<script src="urls.js"></script>
</head>

<body>

<div class="shell">

  <!-- LEFT: WELCOME + STEPS -->
  <section class="panel-left">

    <a class="brand" href="/">
      <span class="brand-mark">M</span>
      <span class="brand-name">MeloTutor</span>
    </a>

    <div class="hero">

      <div class="pill">
        <i></i>
        Join the tutor network
      </div>

      <h1>Start your teaching journey.</h1>

      <p>
        Follow three simple steps to set up your tutor account.
      </p>

    </div>

    <div class="steps" aria-label="Setup steps">

      <div class="step on">
        <b>1</b>
        Create your account
      </div>

      <div class="step">
        <b>2</b>
        Submit your tutor application
      </div>

      <div class="step">
        <b>3</b>
        Choose your certificate pathway
      </div>

    </div>

  </section>


  <!-- RIGHT: REGISTRATION FORM -->
  <section class="panel-right">

    <div class="form-wrap">

      <div class="form-head">

        <h2>Create your account</h2>

        <p>Set up your MeloTutor account to get started.</p>

      </div>


      <form id="signupForm" novalidate>

        <!-- FULL LEGAL NAME -->
        <div class="field">

          <label for="authName">Full legal name</label>

          <input
            id="authName"
            name="full_name"
            type="text"
            autocomplete="name"
            placeholder="e.g. Baraka Juma Mwinyi"
            required
          >

          <div class="hint">
            Enter at least two names.
          </div>

        </div>


        <!-- USERNAME -->
        <div class="field">

          <label for="authUsername">Username</label>

          <input
            id="authUsername"
            name="username"
            type="text"
            autocomplete="username"
            placeholder="e.g. barakajuma"
            minlength="3"
            maxlength="24"
            pattern="[A-Za-z0-9_]{3,24}"
            autocapitalize="none"
            spellcheck="false"
            required
          >

          <div class="hint">
            3–24 characters. Letters, numbers and underscores only.
          </div>

        </div>


        <!-- COUNTRY -->
        <div class="field">

          <label for="authCountry">Country</label>

          <select id="authCountry" name="country_code" required>
            <option value="">Select your country</option>
          </select>

          <div class="hint">
            Sets your flag and currency (KSh for Kenya, TSh for Tanzania, USD elsewhere). You cannot change it later without contacting support.
          </div>

        </div>


        <!-- EMAIL -->
        <div class="field">

          <label for="authEmail">Email address</label>

          <input
            id="authEmail"
            name="email"
            type="email"
            autocomplete="email"
            placeholder="name@example.com"
            required
          >

        </div>


        <!-- PASSWORD -->
        <div class="field">

          <label for="authPassword">Password</label>

          <div class="input-wrap">

            <input
              id="authPassword"
              name="password"
              type="password"
              autocomplete="new-password"
              minlength="6"
              placeholder="At least 6 characters"
              required
            >

            <button
              type="button"
              class="toggle-pw"
              id="togglePw"
              aria-label="Show password"
            >
              Show
            </button>

          </div>

          <div class="hint">
            Use at least 6 characters.
          </div>

        </div>


        <!-- SUBMIT -->
        <button
          class="btn btn-primary"
          id="signupBtn"
          type="submit"
        >
          Create account
        </button>

      </form>


      <!-- GOOGLE SIGNUP -->
      <div class="divider">or</div>

      <button
        class="btn btn-google"
        id="googleBtn"
        type="button"
      >
        <span class="g-mark" aria-hidden="true">G</span>
        Continue with Google
      </button>


      <!-- AUTHENTICATION MESSAGE -->
      <p
        class="msg"
        id="authMessage"
        role="status"
        aria-live="polite"
      ></p>


      <!-- ACCOUNT LINKS -->
      <p class="alt">
        Already have an account?
        <a href="login">Log in</a>
      </p>

      <p class="legal">
        By creating an account you agree to the MeloTutor Terms &amp; Conditions.
      </p>

    </div>

  </section>

</div>


<!-- SCRIPTS -->
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="config.js"></script>
<script src="countries.js"></script>
<script src="referral.js"></script>
<script src="Auth.js"></script>

</body>
</html>

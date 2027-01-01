# PinBoard — Smart Travel Planner

PinBoard is a data-driven travel planning web application that combines real-time external APIs with local user-created trip data. It lets you search for destinations, preview live photos, check current weather and 7-day forecasts, convert travel budgets across currencies, compare destinations side by side, and build day-wise itineraries—all in a responsive single-page interface.

---

## Table of Contents

- [Problem Statement](#problem-statement)
- [Key Features](#key-features)
- [APIs Used](#apis-used)
- [Data Architecture](#data-architecture)
- [Application Flow](#application-flow)
- [Getting Started](#getting-started)
- [Validation & Error Handling](#validation--error-handling)
- [Responsive Behaviour](#responsive-behaviour)
- [Known Limitations](#known-limitations)
- [Future Improvements](#future-improvements)

---

## Problem Statement

Planning a trip usually requires juggling multiple tools—one for weather forecasts, another for currency conversion, a separate app for destination photos, and a spreadsheet or notes app for day-wise itineraries and budgets. **PinBoard** brings these workflows together in one unified workspace where remote destination data and persistent local trip plans stay in sync.

---

## Key Features

### Core Features
- **Destination Search with Autocomplete:** Search for cities worldwide with debounced input, fuzzy matching, and dynamic result cards showing city, region, and country.
- **Live Place Photos:** Preview destination photography filtered by category (Nature, Architecture, Landmark, Street, Food) with a fullscreen lightbox and URL copy tool.
- **Real-Time Weather & 7-Day Forecast:** View current temperature, weather condition, wind speed, humidity, rain probability, sunrise/sunset, local timezone, and a 7-day forecast.
- **Interactive Currency Converter:** Convert travel budgets across supported currency pairs (e.g., INR → EUR, USD → INR, EUR → GBP) with live exchange rates and last-updated timestamps.
- **Day-Wise Itinerary Builder:** Create, edit, delete, filter (by date or category), and sort activities by start time with automatic daily cost calculation.
- **Budget Management:** Track total budget, amount spent, remaining balance, daily average, and spending breakdown by category with live progress indicators.
- **Saved Trips & Persistence:** Save, reopen, rename, duplicate, and delete multiple trips stored in `LocalStorage` so plans survive browser refreshes.
- **Authentication & Account Flow:** User authentication with password reset support.

### Advanced Features
- **Destination Comparison:** Compare two cities side by side across temperature, rain probability, timezone, local time, coordinates, and currency.
- **Overlapping Activity Detection:** Automatically warns when two activities on the same date have conflicting time slots.
- **Debounced Search & Recent History:** Reduces unnecessary API calls while remembering recent searches and quick-pick destinations.
- **UI States & Accessibility:** Dedicated loading skeletons, empty states, actionable error states with retry buttons, and dark/light theme support.

---

## APIs Used

| API | Purpose | Key Required | Documentation |
|---|---|---|---|
| **Open-Meteo Geocoding API** | Search cities, fetch coordinates, timezone, country, and population | No | [Geocoding Docs](https://open-meteo.com/en/docs/geocoding-api) |
| **Open-Meteo Weather API** | Current weather conditions, humidity, wind, sunrise/sunset, and 7-day forecast | No | [Weather Docs](https://open-meteo.com/en/docs) |
| **Frankfurter Currency API** | Live exchange rates and currency conversion | No | [Frankfurter Docs](https://www.frankfurter.dev/) |
| **Wikimedia Commons API** | Real, high-resolution destination photos with CORS support | No | [Commons API](https://commons.wikimedia.org/w/api.php) |

> *Note: Open-Meteo and Frankfurter provide free access without requiring API keys for standard non-commercial use. Please follow each provider's attribution and usage guidelines.*

---

## Data Architecture

Remote API data is intentionally separated from user-created trip data:

| Data | Source | Editable by User | Storage |
|---|---|---:|---|
| City information | Open-Meteo | No | Application state |
| Weather & forecast | Open-Meteo | No | Application state |
| Exchange rates | Frankfurter | No | Application state |
| Destination photos | Wikimedia Commons | No | Application state |
| Saved trips & notes | PinBoard | Yes | `LocalStorage` |
| Itinerary activities | PinBoard | Yes | `LocalStorage` |
| Budget information | PinBoard | Yes | `LocalStorage` |
| Theme & recent searches | PinBoard | Yes | `LocalStorage` |

---

## Application Flow

```mermaid
flowchart TB
    Header["Header: Logo, Destination Search, Saved Trips, Compare, Theme"]

    subgraph Application["Application Body"]
        direction LR
        Sidebar["Sidebar: Dashboard, Saved Trips, Compare, Itinerary, Settings"]
        Main["Main Workspace: Overview, Weather, Photos, Budget, Itinerary"]
    end

    Header --> Application

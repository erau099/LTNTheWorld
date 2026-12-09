import DashboardHeader from "../components/DashboardHeader";

import { useState, useEffect } from "react";

import "../index.css";
import "../App.css";
import "../CDashboard.css";
import "./RecipientDashboard.css";

import { apiFetch } from "../api";
import { ALLERGENS } from "../food-upload/foodDraft.js";

// "Eggs" / "egg", and the older "Dairy" / "Diary" spellings of Milk, compare as the same allergen
function normalizeAllergen(name) {
	const value = (name || "").trim().toLowerCase().replace(/s$/, "");
	return value === "dairy" || value === "diary" ? "milk" : value;
}

function RecipientDashboard() {
	// Set VITE_USE_MOCK_FOOD=true in a local .env.local to test without PostgreSQL.
	// Mock mode is explicit; API failures never masquerade as successful data.
	const useMockFood = import.meta.env.VITE_USE_MOCK_FOOD === "true";
	const [listings, setListings] = useState([]);
	const [listingsLoading, setListingsLoading] = useState(true);
	const [listingsError, setListingsError] = useState("");
	const [retryCount, setRetryCount] = useState(0);

	// Story 327: Distance filter & location states
	const [selectedRadius, setSelectedRadius] = useState("all");
	const [userLocation, setUserLocation] = useState({ lat: 38.5816, lng: -121.4944 }); // Sacramento default

	// Prompt browser geolocation if available
	useEffect(() => {
		if ("geolocation" in navigator) {
			navigator.geolocation.getCurrentPosition(
				(pos) => {
					setUserLocation({
						lat: pos.coords.latitude,
						lng: pos.coords.longitude
					});
				},
				(err) => {
					console.info("Using default Sacramento coordinates for distance search:", err.message);
				},
				{ timeout: 8000 }
			);
		}
	}, []);

	useEffect(() => {
		const controller = new AbortController();

		const mapFood = (item) => {
			const pickupDate = item.pickupTime
				? item.pickupTime.replace("T", " ").slice(0, 16)
				: "Not specified";
			const donorName = item.donorName || item.donor || "Community Donor";
			const rating = item.donorRating != null
				? Number(item.donorRating).toFixed(1)
				: "New";
			return {
				id: item.id,
				food: item.foodItem || "Untitled food",
				donor: donorName,
				pickup: `Pick up: ${pickupDate}`,
				rating,
				category: item.tags || "Uncategorized",
				allergies: typeof item.allergens === "string"
					? item.allergens.split(",").map((value) => value.trim()).filter(Boolean)
					: [],
				description: item.description || "No description provided",
				status: item.status || "UNKNOWN",
				photos: Array.isArray(item.photos) ? item.photos : [],
				distance: item.formattedDistance || null,
				location: item.approximateLocation || item.address || "Sacramento Area",
			};
		};

		async function loadListings() {
			setListingsLoading(true);
			setListingsError("");
			try {
				let food;
				if (useMockFood) {
					food = [
						{ id: 1, foodItem: "Donuts", donorName: "Local Bakery", donorRating: 4.8, description: "Assorted donuts", pickupTime: "2026-10-12T16:00:00", tags: "Fresh / Hot", allergens: "Milk, Wheat", status: "ACTIVE", formattedDistance: "1.2 miles away", approximateLocation: "Sacramento, CA" },
						{ id: 2, foodItem: "Canned Tuna", donorName: "Neighborhood Pantry", donorRating: 4.5, description: "Unopened cans", pickupTime: "2026-10-12T17:00:00", tags: "Canned", allergens: "Fish", status: "UNAVAILABLE", formattedDistance: "3.5 miles away", approximateLocation: "Sacramento, CA" },
					];
				} else {
					const params = new URLSearchParams();
					if (userLocation) {
						params.append("lat", userLocation.lat);
						params.append("lng", userLocation.lng);
					}
					if (selectedRadius !== "all") {
						params.append("radiusMiles", selectedRadius);
					}
					const url = `/api/food?${params.toString()}`;
					const response = await fetch(url, { signal: controller.signal });
					if (!response.ok) throw new Error(`Food API returned ${response.status}`);
					food = await response.json();
				}
				if (!Array.isArray(food)) throw new Error("Food API did not return a list");
				const activeFood = food.filter((item) => (item.status || "ACTIVE").toUpperCase() === "ACTIVE");
				if (!controller.signal.aborted) setListings(activeFood.map(mapFood));
			} catch (error) {
				if (!controller.signal.aborted) {
					console.error("Error loading food listings:", error);
					setListingsError("Unable to load food listings. Please try again later.");
					setListings([]);
				}
			} finally {
				if (!controller.signal.aborted) setListingsLoading(false);
			}
		}
		loadListings();
		return () => controller.abort();
	}, [useMockFood, retryCount, userLocation, selectedRadius]);

	// DT-51: recipients can request food once per cooldown window
	const [cooldown, setCooldown] = useState(null);
	const loadCooldown = () => {
		if (useMockFood) return;
		apiFetch("/api/orders/cooldown")
			.then((res) => (res.ok ? res.json() : null))
			.then(setCooldown)
			.catch(() => setCooldown(null));
	};
	useEffect(loadCooldown, [useMockFood]);

	const coolingDown = cooldown && !cooldown.canRequest;
	const nextRequestText = coolingDown
		? new Date(cooldown.nextRequestAt).toLocaleString([], {
				weekday: "short",
				hour: "numeric",
				minute: "2-digit",
			})
		: "";

	// Handles the action to request a food listing
	const [requestLoading, setRequestLoading] = useState(false);
	const handleFoodRequest = async () => {
		if (!selectListing?.id) {
			alert("Please select a food listing.");
			return;
		}
		if (useMockFood) {
			alert("Food requests are unavailable in mock mode.");
			return;
		}
		setRequestLoading(true);
		try {
			const response = await apiFetch(`/api/orders/${selectListing.id}`, {
				method: "POST",
			});
			if (!response.ok) {
				const message = await response.text();
				throw new Error(message || "Failed to request food.");
			}
			alert("Food requested successfully!");
			loadCooldown();

			// Close the popup
			setListings((prev) => prev.filter((item) => item.id !== selectListing.id));
			setSelectListing(false);

		} catch (error) {
			console.error("Error requesting food:", error);
			alert(error.message);
		} finally {
			setRequestLoading(false);
		}
	};

	// Handles the cards to be able to be shown when clicked
	const [selectListing, setSelectListing] = useState(false);
	const [reportOpen, setReportOpen] = useState(false);
	const [reportReason, setReportReason] = useState("");
	const [reportDescription, setReportDescription] = useState("");
	const [reportSubmitting, setReportSubmitting] = useState(false);
	const [reportFeedback, setReportFeedback] = useState("");

	const closeListingModal = () => {
		setSelectListing(false);
		setReportOpen(false);
		setReportReason("");
		setReportDescription("");
		setReportFeedback("");
	};

	const handleSubmitReport = async (e) => {
		e.preventDefault();
		if (!selectListing?.id || !reportReason.trim()) return;
		setReportSubmitting(true);
		setReportFeedback("");
		try {
			const res = await apiFetch("/api/reports", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					reportType: "LISTING",
					foodListingId: selectListing.id,
					reason: reportReason.trim(),
					description: reportDescription.trim() || undefined,
				}),
			});
			if (res.ok) {
				setReportFeedback("Report submitted for administrator review.");
				setReportOpen(false);
				setReportReason("");
				setReportDescription("");
			} else {
				const msg = await res.text();
				setReportFeedback(msg || "Unable to submit report.");
			}
		} catch {
			setReportFeedback("Could not reach the server to submit report.");
		} finally {
			setReportSubmitting(false);
		}
	};
	// Handles the filtering for the listings
	const [selectFiltering, setSelectedFiltering] = useState("all");

	// Search box and allergen filter, combined with the category tabs
	const [searchText, setSearchText] = useState("");
	const [excludedAllergens, setExcludedAllergens] = useState([]);

	const toggleExcludedAllergen = (allergen) => {
		setExcludedAllergens((prev) =>
			prev.includes(allergen) ? prev.filter((a) => a !== allergen) : [...prev, allergen]
		);
	};

	const clearFilters = () => {
		setSearchText("");
		setExcludedAllergens([]);
		setSelectedFiltering("all");
	};

	const filtersActive = searchText.trim() !== "" || excludedAllergens.length > 0 || selectFiltering !== "all";

	const filteredListings = listings.filter((item) => {
		const matchesCategory = selectFiltering === "all" || item.category === selectFiltering;

		const query = searchText.trim().toLowerCase();
		const matchesSearch =
			!query ||
			[item.food, item.description, item.category, item.donor].some((text) =>
				(text || "").toLowerCase().includes(query)
			);

		const listingAllergens = item.allergies.map(normalizeAllergen);
		const safeForMe = excludedAllergens.every(
			(allergen) => !listingAllergens.includes(normalizeAllergen(allergen))
		);

		return matchesCategory && matchesSearch && safeForMe;
	});

	// Stores the logged-in recipient's saved allergies
	const [recipientAllergies, setRecipientAllergies] = useState([]);

	// Loads the logged-in recipient's allergies from the backend
	useEffect(() => {
		fetch("/api/users/me/allergies", {
			credentials: "include",
		})
			.then((response) => {
				if (!response.ok) {
					throw new Error("Unable to load allergies");
				}
				return response.text();
			})
			.then((allergies) => {
				const allergyList = allergies
					? allergies.split(",").map((allergy) => allergy.trim()).filter(Boolean)
					: [];
				setRecipientAllergies(allergyList);
			})
			.catch((error) => {
				console.error("Error loading recipient allergies:", error);
			});
	}, []);

	// Checks the selected food listing against the recipient's saved allergies
	const handleListingClick = async (item) => {
		if (!useMockFood) {
			try {
				const response = await fetch(`/api/food/${item.id}`, { credentials: "include" });
				if (response.ok) {
					const latestListing = await response.json();

					if (latestListing.status?.toUpperCase() === "ON_HOLD") {
						alert("This food listing is temporarily unavailable because it is on hold.");
						setListings((prev) => prev.filter((listing) => listing.id !== item.id));
						return;
					}

					if (latestListing.status?.toUpperCase() !== "ACTIVE") {
						alert("This food listing is no longer available.");
						setListings((prev) => prev.filter((listing) => listing.id !== item.id));
						return;
					}
				} else if (response.status === 404) {
					alert("This food listing is no longer available.");
					setListings((prev) => prev.filter((listing) => listing.id !== item.id));
					return;
				}
			} catch (error) {
				console.error("Unable to recheck food listing status:", error);
			}
		}

		const listingAllergies = item.allergies || [];

		const matchingAllergies = listingAllergies.filter((listingAllergy) =>
			recipientAllergies.some((recipientAllergy) =>
				recipientAllergy.toLowerCase().replace(/s$/, "") ===
				listingAllergy.toLowerCase().replace(/s$/, "")
			)
		);

		if (matchingAllergies.length > 0) {
			alert(
				`Allergy Warning! This food contains: ${matchingAllergies.join(", ")}`
			);
		}

		setSelectListing(item);
	};

	const getFoodCondition = (item) => {
		return item.tags || item.category || "Not specified";
	};

	return (
		<div className="recipient-dashboard">
			{/* Unified signed-in header */}
			<DashboardHeader role="recipient" userLocation={userLocation} />

			{/* Main dashboard content */}
			<main className="recipient-main">
				{/* Filter buttons for food categories & distance radius (Story 327) */}
				<div className="filter-controls-container">
					<div className="filter-row">
						<button className={selectFiltering === "all" ? "filter-button active" : "filter-button"} onClick={() => setSelectedFiltering("all")}>All Categories</button>
						<button className={selectFiltering === "Fresh / Hot" ? "filter-button active" : "filter-button"} onClick={() => setSelectedFiltering("Fresh / Hot")}>Fresh / Hot</button>
						<button className={selectFiltering === "Canned" ? "filter-button active" : "filter-button"} onClick={() => setSelectedFiltering("Canned")}>Canned</button>
					</div>

					<div className="filter-row distance-filter-row">
						<span className="distance-filter-label">Distance:</span>
						<button className={selectedRadius === "all" ? "filter-button active" : "filter-button"} onClick={() => setSelectedRadius("all")}>All</button>
						<button className={selectedRadius === "5" ? "filter-button active" : "filter-button"} onClick={() => setSelectedRadius("5")}>5 Miles</button>
						<button className={selectedRadius === "10" ? "filter-button active" : "filter-button"} onClick={() => setSelectedRadius("10")}>10 Miles</button>
						<button className={selectedRadius === "25" ? "filter-button active" : "filter-button"} onClick={() => setSelectedRadius("25")}>25 Miles</button>
					</div>
				</div>

				{/* Search and allergen filter */}
				<div className="listing-search-row">
					<input
						type="search"
						className="listing-search"
						placeholder="Search food or keyword"
						aria-label="Search food listings"
						value={searchText}
						onChange={(e) => setSearchText(e.target.value)}
					/>
				</div>
				<div className="allergen-filter-row" role="group" aria-label="Hide food containing">
					<span className="allergen-filter-label">Hide food containing:</span>
					{ALLERGENS.map((allergen) => (
						<button
							key={allergen}
							type="button"
							className={excludedAllergens.includes(allergen) ? "allergen-chip active" : "allergen-chip"}
							aria-pressed={excludedAllergens.includes(allergen)}
							onClick={() => toggleExcludedAllergen(allergen)}
						>
							{allergen}
						</button>
					))}
				</div>
				
				<h2>Top Picks:</h2>

				{coolingDown && (
					<p className="cooldown-notice" role="status">
						To keep things fair, you can request food once every {cooldown.cooldownHours} hours.
						You can request again on <strong>{nextRequestText}</strong>.
					</p>
				)}

				{/* Food cards shown to recipients */}
				{useMockFood && <p role="status">Demo food listings (mock mode)</p>}
				{listingsLoading && <p role="status">Loading food listings...</p>}
				{listingsError && (
					<div role="alert">
						<p>{listingsError}</p>
						<button type="button" onClick={() => setRetryCount((count) => count + 1)}>Retry</button>
					</div>
				)}
				{!listingsLoading && !listingsError && filteredListings.length === 0 && (
					<div className="no-results" role="status">
						<p>
							{listings.length === 0
								? "No food listings are available right now."
								: "No food listings match your search and filters."}
						</p>
						{filtersActive && listings.length > 0 && (
							<button type="button" className="filter-button" onClick={clearFilters}>
								Clear filters
							</button>
						)}
					</div>
				)}
				<section className="top-picks-grid">
					{filteredListings.map((item) => (
						<article className="food-card"
									key={item.id}
									onClick={() => handleListingClick(item)}>
							<div className="food-image"
								style={item.photos?.length ? {
									backgroundImage: `url(${item.photos[0]})`,
									backgroundSize: "cover",
									backgroundPosition: "center",
								} : undefined}
							>
								<span className="category-tag">{getFoodCondition(item)}</span>
							</div>

							<div className="food-info">
								<div>
									<p className="food-title">
										<strong>{item.donor}:</strong> {item.food}
									</p>

									<p className="pickup-time">{item.pickup}</p>
									<p className="pickup-location-meta">
										📍 {item.location}
										{item.distance && <span className="card-distance-pill">{item.distance}</span>}
									</p>
								</div>

								<div className="rating">
									<span>★</span>
									{item.rating}
								</div>
							</div>
						</article>
					))}
				</section>

				<section>
					{selectListing && (
						<div
							className="food_card_popup"
							onClick={closeListingModal}
						>
							<div
								className="food_popup_background"
								role="dialog"
								aria-modal="true"
								aria-label={`${selectListing.food} details`}
								onClick={(e) => e.stopPropagation()}
							>
								<div className="food-popup-heading">
									<div>
										<span className="food-popup-eyebrow">
											FOOD LISTING
										</span>
										<h2>{selectListing.food}</h2>
									</div>

									<button
										type="button"
										className="food-popup-close"
										aria-label="Close food details"
										onClick={closeListingModal}
									>
										×
									</button>
								</div>

								<div className="food-popup-content">
									<div className="food-popup-hero">
										<div
											className="food_popup_image"
											role="img"
											aria-label={selectListing.photos?.length ? `${selectListing.food} photograph` : "Placeholder food photograph"}
											style={selectListing.photos?.length ? {
												backgroundImage: `url(${selectListing.photos[0]})`,
												backgroundSize: "cover",
												backgroundPosition: "center",
											} : undefined}
										/>

										<span
											className={`food-status-badge ${
												selectListing.status === "ACTIVE"
													? "available"
													: selectListing.status === "UNAVAILABLE"
													? "unavailable"
													: "unknown"
											}`}
										>
											●{" "}
											{selectListing.status === "ACTIVE"
												? "Available"
												: selectListing.status === "UNAVAILABLE"
												? "Unavailable"
												: "Status unknown"}
										</span>
									</div>

									<div className="food-popup-section food-popup-donor">
										<span className="food-popup-label">
											POSTED BY
										</span>
										<strong>{selectListing.donor}</strong>
									</div>

									<div className="food-popup-section">
										<h3>About this food</h3>
										<p className="food-popup-description">
											{selectListing.description ||
												"No description provided."}
										</p>
									</div>

									<div className="food-popup-details-grid">
										<div className="food-popup-section">
											<h3>Category</h3>
											<span className="food-popup-tag">
												{selectListing.category}
											</span>
										</div>

										<div className="food-popup-section">
											<h3>Pickup time</h3>
											<p className="food-popup-pickup">
												◷ {selectListing.pickup}
											</p>
										</div>

										<div className="food-popup-section">
											<h3>Approximate Location</h3>
											<p className="food-popup-pickup">
												📍 {selectListing.location}
												{selectListing.distance && ` (${selectListing.distance})`}
											</p>
											<small className="food-popup-privacy-note">
												🔒 Full street address revealed once claim is approved.
											</small>
										</div>
									</div>

									<div className="food-popup-section">
										<h3>Allergen information</h3>

										<div className="food-popup-tags">
											{selectListing.allergies?.length ? (
												selectListing.allergies.map(
													(allergy, index) => (
														<span
															className="food-popup-allergen"
															key={`${allergy}-${index}`}
														>
															{allergy}
														</span>
													)
												)
											) : (
												<span className="food-popup-muted">
													No allergens listed (not a guarantee
													of allergen-free food).
												</span>
											)}
										</div>
									</div>

									{reportFeedback && (
										<p className="food-popup-report-feedback" role="status">
											{reportFeedback}
										</p>
									)}

									{reportOpen && (
										<form className="food-popup-report-form" onSubmit={handleSubmitReport}>
											<label htmlFor="report-reason">Reason for report</label>
											<select
												id="report-reason"
												value={reportReason}
												onChange={(e) => setReportReason(e.target.value)}
												required
											>
												<option value="">Select a reason...</option>
												<option value="Expired or unsafe food">Expired or unsafe food</option>
												<option value="Misleading description or photos">Misleading description or photos</option>
												<option value="Inappropriate content">Inappropriate content</option>
												<option value="Spam or duplicate listing">Spam or duplicate listing</option>
											</select>
											<textarea
												rows={2}
												placeholder="Optional details for moderators..."
												value={reportDescription}
												onChange={(e) => setReportDescription(e.target.value)}
											/>
											<div className="food-popup-report-buttons">
												<button type="button" onClick={() => setReportOpen(false)}>Cancel</button>
												<button type="submit" disabled={reportSubmitting || !reportReason}>
													{reportSubmitting ? "Submitting..." : "Submit Report"}
												</button>
											</div>
										</form>
									)}
								</div>

								<div className="food-popup-actions">
									<button
										type="button"
										className="food-popup-back"
										onClick={closeListingModal}
									>
										Back to listings
									</button>

									{!useMockFood && (
										<button
											type="button"
											className="food-popup-report-btn"
											onClick={() => setReportOpen((prev) => !prev)}
										>
											Report Listing
										</button>
									)}

									<button
										type="button"
										className="food-popup-submit"
										onClick={handleFoodRequest}
										disabled={requestLoading || useMockFood || coolingDown}
										title={coolingDown ? `You can request again on ${nextRequestText}` : undefined}>
										{requestLoading
											? "Submitting..."
											: coolingDown
												? `Available ${nextRequestText}`
												: "Request Food"}
									</button>
								</div>
							</div>
						</div>
					)}
				</section>
			</main>
		</div>
	);
}

export default RecipientDashboard;
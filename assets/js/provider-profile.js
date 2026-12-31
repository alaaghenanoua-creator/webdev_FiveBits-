const BOOK_URL = "request-provider.html";//refers to book an appointement button 

function createServiceCard(service) {
  const title = document.createElement("h3");
  title.textContent = service.name;

  const description = document.createElement("p");
  description.className = "service-desc";
  description.textContent = service.description;

  const meta = document.createElement("ul");
  meta.className = "service-meta";

  const durationItem = document.createElement("li");
  durationItem.textContent = ISHARA.util.durationLabel(service.duration_minutes);
  meta.append(durationItem);

  for (const method of methodNames(service.methods)) {
    const methodItem = document.createElement("li");
    methodItem.textContent = method;
    meta.append(methodItem);
  }

  const info = document.createElement("div");
  info.append(title, description, meta);

  const price = document.createElement("div");
  price.className = "service-price";
  price.textContent = ISHARA.util.money(service.price, service.currency);

  const card = document.createElement("article");
  card.className = "service-card";
  card.append(info, price);
  return card;
}

async function showProvider() {
  const id = getId() || (ISHARA.publicData.getAllApprovedServiceProviders()[0] || {}).user_id;//if we didnt find an id we display first provider 
    const localProfile = id ? ISHARA.publicData.getServiceProviderById(id) : null;

  if (!localProfile) {
    notFound();
    return;
  }

  const provider = await loadProfile("api/provider-profile.php", localProfile);

  const providerName = provider.organization_name || provider.full_name;
  const place = provider.location || {};

  document.title = providerName + " – ISHARA";

  setText("#provider-name", providerName);
  showPhoto(document.querySelector("#profile-photo"), provider.profile_picture, providerName);
  setText("#provider-role", provider.service_type + (provider.operator_name ? " · " + provider.operator_name : ""));
  setText("#provider-location", placeText(provider.location));
  setText("#provider-type", provider.service_type);

  setText("#provider-services-count", String(provider.services.length));
  setText("#provider-methods-count", String(provider.supported_methods.length));

  setText("#provider-bio", provider.description || "This organization has not written a description yet.");

  const serviceList = document.querySelector("#provider-services");
  if (provider.services.length === 0) {
    const note = document.createElement("p");
    note.className = "service-desc";
    note.textContent = "No services listed yet.";
    serviceList.append(note);
  } else {
    for (const service of provider.services) {
      serviceList.append(createServiceCard(service));
    }
  }

  if (provider.supported_methods.length > 0) {
    addChips("#provider-methods", methodNames(provider.supported_methods));
  } else {
    hide("#methods");
  }

  showHours(ISHARA.publicData.getProviderAvailability(provider.user_id));

  const addressLines = [place.address, placeText(place)].filter(Boolean);
  if (addressLines.length > 0) {
    setLines("#provider-address", addressLines);
  } else {
    setText("#provider-address", "Address not specified");
  }

  if (provider.operator_name) {
    addRow("#contact-body", "Contact person", provider.operator_name, false);
  }

  if (provider.website && /^https?:\/\//i.test(provider.website)) {
    const link = document.createElement("a");
    link.href = provider.website;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = provider.website.replace(/^https?:\/\//i, "");

    const labelCell = document.createElement("td");
    labelCell.textContent = "Website";
    const linkCell = document.createElement("td");
    linkCell.append(link);
    const row = document.createElement("tr");
    row.append(labelCell, linkCell);
    document.querySelector("#contact-body").append(row);
  }


    setupRequestButton("#book-link", BOOK_URL + "?provider=" + encodeURIComponent(provider.user_id));
}

showProvider();

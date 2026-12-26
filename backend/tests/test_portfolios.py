from conftest import content, login_as, make_user


def create(client, slug="alex", **kwargs):
    return client.post("/api/portfolios", json={"slug": slug, "draft_content": content(**kwargs)})


def test_requires_sign_in(client):
    assert client.get("/api/portfolios").status_code == 401
    assert create(client).status_code == 401


def test_create_list_and_read(client):
    owner = login_as(make_user())
    response = create(owner)
    assert response.status_code == 201
    body = response.json()
    assert body["slug"] == "alex" and body["published"] is False
    assert [item["slug"] for item in owner.get("/api/portfolios").json()] == ["alex"]
    assert owner.get("/api/portfolios/alex").json()["draft_content"]["name"] == "Alex Morgan"


def test_slug_rules(client):
    owner = login_as(make_user())
    assert create(owner, slug="admin").status_code == 409
    assert create(owner, slug="ab").status_code == 422
    assert create(owner, slug="Has Spaces").status_code == 422
    assert create(owner, slug="taken").status_code == 201
    assert create(owner, slug="taken").status_code == 409


def test_unknown_template_is_rejected(client):
    owner = login_as(make_user())
    assert create(owner, template_id="not-real").status_code == 422


def test_arsenal_is_public_and_publishes_colors(client):
    owner = login_as(make_user("arsenal@example.com"))
    assert owner.get("/api/auth/session").json()["is_admin"] is False
    colors = {"arsenal": {"ff6a2a": "#22aacc"}}
    assert create(owner, template_id="arsenal", colors=colors).status_code == 201
    assert owner.post("/api/portfolios/alex/publish").status_code == 200
    published = client.get("/api/public/alex").json()["published_content"]
    assert published["template_id"] == "arsenal"
    assert published["colors"] == colors


def test_colors_follow_draft_publish_and_reset(client):
    owner = login_as(make_user())
    colors = {"editorial": {"f6f1e7": "#123456"}, "terminal": {"7ee787": "#ABCDEF"}}
    assert create(owner, colors=colors).status_code == 201
    assert owner.get("/api/portfolios/alex").json()["draft_content"]["colors"] == colors
    assert owner.post("/api/portfolios/alex/publish").status_code == 200
    assert client.get("/api/public/alex").json()["published_content"]["colors"] == colors
    detail = owner.get("/api/portfolios/alex").json()
    draft = detail["draft_content"]
    draft["colors"] = {}
    assert owner.put("/api/portfolios/alex", json={"draft_content": draft, "base_revision": detail["revision"]}).status_code == 200
    assert client.get("/api/public/alex").json()["published_content"]["colors"] == colors
    assert owner.post("/api/portfolios/alex/publish").status_code == 200
    assert client.get("/api/public/alex").json()["published_content"]["colors"] == {}


def test_colors_reject_css_injection_and_keep_original_defaults(client):
    owner = login_as(make_user())
    assert create(owner).json()["draft_content"]["colors"] == {}
    for key, value in [("bad;}", "#123456"), ("ffffff", "red; background:url(https://example.com)"), ("ffffff", "#12345g")]:
        assert create(owner, slug="bad-colors", colors={"editorial": {key: value}}).status_code == 422


def test_astral_nexus_can_be_created_and_published(client):
    owner = login_as(make_user())
    assert create(owner, template_id="astral-nexus", trainer_contact_email="hello@example.com").status_code == 201
    assert owner.post("/api/portfolios/alex/publish").status_code == 200
    published = client.get("/api/public/alex").json()["published_content"]
    assert published["template_id"] == "astral-nexus"
    assert published["trainer_contact_email"] == "hello@example.com"


def test_limit_of_five_per_user(client):
    owner = login_as(make_user())
    for number in range(5):
        assert create(owner, slug=f"site-{number}").status_code == 201
    assert create(owner, slug="site-5").status_code == 409
    other = login_as(make_user("sam@example.com"))
    assert create(other, slug="sams-site").status_code == 201


def test_configured_admin_has_unlimited_slots_with_normal_ownership(client, monkeypatch):
    monkeypatch.setenv("PORTFOLABS_ADMIN_EMAIL", " ADMIN@example.com ")
    admin = login_as(make_user("admin@example.com"))
    owner = login_as(make_user("owner@example.com"))

    assert admin.get("/api/auth/session").json()["is_admin"] is True
    assert owner.get("/api/auth/session").json()["is_admin"] is False
    for number in range(6):
        assert create(admin, slug=f"admin-{number}").status_code == 201
    assert create(owner, slug="owners-site").status_code == 201
    assert admin.get("/api/portfolios/owners-site").status_code == 404
    assert len(admin.get("/api/portfolios").json()) == 6


def test_public_branding_depends_on_owner_not_viewer(client, monkeypatch):
    monkeypatch.setenv("PORTFOLABS_ADMIN_EMAIL", "admin@example.com")
    admin = login_as(make_user("admin@example.com"))
    owner = login_as(make_user("owner@example.com"))
    assert create(admin, slug="admin-site").status_code == 201
    assert create(owner, slug="owner-site").status_code == 201
    assert admin.post("/api/portfolios/admin-site/publish").status_code == 200
    assert owner.post("/api/portfolios/owner-site/publish").status_code == 200
    assert client.get("/api/public/admin-site").json()["show_branding"] is False
    assert admin.get("/api/public/owner-site").json()["show_branding"] is True


def test_trainer_journal_requires_admin_and_preserves_encounters(client, monkeypatch):
    monkeypatch.setenv("PORTFOLABS_ADMIN_EMAIL", "admin@example.com")
    admin = login_as(make_user("admin@example.com"))
    visitor = login_as(make_user("viewer@example.com"))
    project = {"title": "Trip2gether", "trainer_game": "train"}
    assert create(visitor, template_id="trainer-journal", projects=[project]).status_code == 403
    assert create(admin, template_id="trainer-journal", projects=[project, project]).status_code == 422
    assert create(admin, template_id="trainer-journal", projects=[project]).status_code == 201
    assert admin.post("/api/portfolios/alex/publish").status_code == 200
    public = client.get("/api/public/alex").json()
    assert public["published_content"]["projects"][0]["trainer_game"] == "train"
    monkeypatch.delenv("PORTFOLABS_ADMIN_EMAIL")
    assert admin.post("/api/portfolios/alex/publish").status_code == 403


def test_other_users_cannot_touch_a_portfolio(client):
    owner = login_as(make_user())
    create(owner)
    stranger = login_as(make_user("sam@example.com"))
    assert stranger.get("/api/portfolios/alex").status_code == 404
    assert stranger.put("/api/portfolios/alex", json={"draft_content": content(name="Hacked")}).status_code == 404
    assert stranger.post("/api/portfolios/alex/publish").status_code == 404
    assert stranger.delete("/api/portfolios/alex").status_code == 404
    assert owner.get("/api/portfolios/alex").json()["draft_content"]["name"] == "Alex Morgan"


def test_publish_flow_keeps_drafts_private(client):
    owner = login_as(make_user())
    create(owner)
    assert client.get("/api/public/alex").status_code == 404

    published = owner.post("/api/portfolios/alex/publish").json()
    assert published["published"] is True and published["has_unpublished_changes"] is False
    assert client.get("/api/public/alex").json()["published_content"]["name"] == "Alex Morgan"

    edited = owner.put("/api/portfolios/alex", json={"draft_content": content(name="New Name")}).json()
    assert edited["has_unpublished_changes"] is True
    assert client.get("/api/public/alex").json()["published_content"]["name"] == "Alex Morgan"

    owner.post("/api/portfolios/alex/publish")
    assert client.get("/api/public/alex").json()["published_content"]["name"] == "New Name"

    owner.post("/api/portfolios/alex/unpublish")
    assert client.get("/api/public/alex").status_code == 404


def test_delete(client):
    owner = login_as(make_user())
    create(owner)
    owner.post("/api/portfolios/alex/publish")
    assert owner.delete("/api/portfolios/alex").status_code == 204
    assert client.get("/api/public/alex").status_code == 404
    assert owner.get("/api/portfolios").json() == []


def test_javascript_links_are_rejected(client):
    owner = login_as(make_user())
    bad = content(links=[{"label": "x", "url": "javascript:alert(1)"}])
    response = owner.post("/api/portfolios", json={"slug": "evil", "draft_content": bad})
    assert response.status_code == 422


# ---- two tabs saving at once


def revision_of(owner, slug="alex"):
    return owner.get(f"/api/portfolios/{slug}").json()["revision"]


def save(owner, name, revision, slug="alex"):
    return owner.put(f"/api/portfolios/{slug}", json={"draft_content": content(name=name), "base_revision": revision})


def test_a_stale_tab_can_not_overwrite_newer_work(client):
    owner = login_as(make_user())
    create(owner, "alex")
    first = revision_of(owner)
    assert save(owner, "Tab one", first).status_code == 200  # tab one saves
    stale = save(owner, "Tab two", first)  # tab two still holds the old revision
    assert stale.status_code == 409 and "another tab" in stale.json()["detail"]
    assert owner.get("/api/portfolios/alex").json()["draft_content"]["name"] == "Tab one"
    assert save(owner, "Tab two", revision_of(owner)).status_code == 200  # after reloading it works


def test_every_save_moves_the_revision_forward(client):
    owner = login_as(make_user())
    create(owner, "alex")
    numbers = [revision_of(owner)]
    for name in ("One", "Two", "Three"):
        save(owner, name, numbers[-1])
        numbers.append(revision_of(owner))
    assert numbers == [0, 1, 2, 3]


def test_saving_without_a_revision_still_works(client):
    owner = login_as(make_user())
    create(owner, "alex")
    assert owner.put("/api/portfolios/alex", json={"draft_content": content(name="Older client")}).status_code == 200


# ---- renaming an address


def rename(owner, old, new):
    return owner.patch(f"/api/portfolios/{old}/address", json={"slug": new})


def test_renaming_moves_the_portfolio_and_keeps_the_old_link_working(client):
    owner = login_as(make_user())
    create(owner, "old-name")
    owner.post("/api/portfolios/old-name/publish")

    assert rename(owner, "old-name", "new-name").json()["slug"] == "new-name"
    assert client.get("/api/public/new-name").status_code == 200
    assert client.get("/api/public/old-name").status_code == 404  # the page lives at the new address
    assert client.get("/api/public/old-name/redirect").json() == {"to": "new-name"}  # ...and the old one points there
    assert [item["slug"] for item in owner.get("/api/portfolios").json()] == ["new-name"]


def test_renaming_follows_chains_and_can_go_back(client):
    owner = login_as(make_user())
    create(owner, "first-name")
    rename(owner, "first-name", "second-name")
    rename(owner, "second-name", "third-name")
    assert client.get("/api/public/first-name/redirect").json() == {"to": "third-name"}  # not stuck on the middle step
    assert client.get("/api/public/second-name/redirect").json() == {"to": "third-name"}

    assert rename(owner, "third-name", "first-name").status_code == 200  # reclaiming an earlier address
    assert client.get("/api/public/first-name/redirect").status_code == 404


def test_renaming_follows_the_same_rules_as_creating(client):
    alex = login_as(make_user())
    sam = login_as(make_user("sam@example.com"))
    create(alex, "alex-site")
    create(sam, "sam-site")
    assert rename(alex, "alex-site", "admin").status_code == 409  # reserved
    assert rename(alex, "alex-site", "ab").status_code == 422  # too short
    assert rename(alex, "alex-site", "Bad Name").status_code == 422
    assert rename(alex, "alex-site", "sam-site").status_code == 409  # taken
    rename(sam, "sam-site", "sam-renamed")
    assert rename(alex, "alex-site", "sam-site").status_code == 409  # sam's old address is held for sam
    assert rename(alex, "no-such-site", "whatever").status_code == 404


def test_nobody_else_can_rename_my_portfolio(client):
    alex = login_as(make_user())
    sam = login_as(make_user("sam@example.com"))
    create(alex, "alex-site")
    assert rename(sam, "alex-site", "stolen").status_code == 404
    assert client.get("/api/public/alex-site/redirect").status_code == 404


def test_deleting_a_renamed_portfolio_stops_the_redirect(client):
    owner = login_as(make_user())
    create(owner, "old-name")
    rename(owner, "old-name", "new-name")
    owner.delete("/api/portfolios/new-name")
    assert client.get("/api/public/old-name/redirect").status_code == 404
    other = login_as(make_user("sam@example.com"))
    assert create(other, "old-name").status_code == 409  # still reserved for a while


def test_renaming_is_rate_limited(client):
    owner = login_as(make_user())
    create(owner, "name-0")
    codes = [rename(owner, f"name-{n}", f"name-{n + 1}").status_code for n in range(11)]
    assert codes[:10] == [200] * 10 and codes[10] == 429


def test_career_sections_and_project_link_publish_with_the_draft(client):
    owner = login_as(make_user())
    original = create(owner).json()
    assert original["draft_content"]["experience"] == []
    assert original["draft_content"]["credentials"] == []
    owner.post("/api/portfolios/alex/publish")

    additions = {
        "experience": [{
            "role": "Software Engineer", "company": "Example Labs", "location": "India",
            "dates": "Jan 2024 – Present", "description": "Built a dashboard.",
        }],
        "credentials": [{
            "title": "Cloud Certification", "issuer": "Example Academy",
            "date": "2025", "url": "https://example.com/certificate",
        }],
        "projects": [{
            "title": "Weather Desk", "description": "", "url": "https://example.com/weather",
        }],
    }
    saved = owner.put("/api/portfolios/alex", json={
        "base_revision": original["revision"], "draft_content": content(**additions),
    })
    assert saved.status_code == 200
    assert saved.json()["draft_content"]["experience"] == additions["experience"]
    assert client.get("/api/public/alex").json()["published_content"]["credentials"] == []

    assert owner.post("/api/portfolios/alex/publish").status_code == 200
    published = client.get("/api/public/alex").json()["published_content"]
    assert published["experience"] == additions["experience"]
    assert published["credentials"] == additions["credentials"]
    assert published["projects"][0]["url"] == additions["projects"][0]["url"]


def test_ember_dragon_is_public_and_publishes_colors(client):
    owner = login_as(make_user("ember-dragon@example.com"))
    assert owner.get("/api/auth/session").json()["is_admin"] is False
    colors = {"ember-dragon": {"ff3b1f": "#22aacc"}}
    assert create(owner, template_id="ember-dragon", colors=colors).status_code == 201
    assert owner.post("/api/portfolios/alex/publish").status_code == 200
    published = client.get("/api/public/alex").json()["published_content"]
    assert published["template_id"] == "ember-dragon"
    assert published["colors"] == colors


def test_spiral_studio_is_public_and_publishes_colors(client):
    owner = login_as(make_user("spiral-studio@example.com"))
    assert owner.get("/api/auth/session").json()["is_admin"] is False
    colors = {"spiral-studio": {"ffbe75": "#22aacc"}}
    assert create(owner, template_id="spiral-studio", colors=colors).status_code == 201
    assert owner.post("/api/portfolios/alex/publish").status_code == 200
    published = client.get("/api/public/alex").json()["published_content"]
    assert published["template_id"] == "spiral-studio"
    assert published["colors"] == colors


def test_elastic_persona_is_admin_only_for_create_update_and_publish(client, monkeypatch):
    monkeypatch.setenv("PORTFOLABS_ADMIN_EMAIL", "admin@example.com")
    admin = login_as(make_user("admin@example.com"))
    visitor = login_as(make_user("visitor@example.com"))
    assert create(visitor, template_id="elastic-persona").status_code == 403
    assert create(visitor, slug="visitor-site").status_code == 201
    assert visitor.put("/api/portfolios/visitor-site", json={"draft_content": content(template_id="elastic-persona")}).status_code == 403
    colors = {"elastic-persona": {"be5d35": "#227799"}}
    assert create(admin, template_id="elastic-persona", colors=colors).status_code == 201
    assert admin.post("/api/portfolios/alex/publish").status_code == 200
    published = client.get("/api/public/alex").json()
    assert published["published_content"]["template_id"] == "elastic-persona"
    assert published["published_content"]["colors"] == colors
    assert published["show_branding"] is False
    monkeypatch.setenv("PORTFOLABS_ADMIN_EMAIL", "different-admin@example.com")
    assert admin.put("/api/portfolios/alex", json={"draft_content": content(template_id="elastic-persona")}).status_code == 403
    assert admin.post("/api/portfolios/alex/publish").status_code == 403


def test_neon_boulevard_is_admin_only_for_create_update_and_publish(client, monkeypatch):
    monkeypatch.setenv("PORTFOLABS_ADMIN_EMAIL", "admin@example.com")
    admin = login_as(make_user("admin@example.com"))
    visitor = login_as(make_user("visitor@example.com"))
    assert create(visitor, template_id="neon-boulevard").status_code == 403
    assert create(visitor, slug="visitor-site").status_code == 201
    assert visitor.put("/api/portfolios/visitor-site", json={"draft_content": content(template_id="neon-boulevard")}).status_code == 403
    colors = {"neon-boulevard": {"be5d35": "#227799"}}
    assert create(admin, template_id="neon-boulevard", colors=colors).status_code == 201
    assert admin.post("/api/portfolios/alex/publish").status_code == 200
    published = client.get("/api/public/alex").json()
    assert published["published_content"]["template_id"] == "neon-boulevard"
    assert published["published_content"]["colors"] == colors
    assert published["show_branding"] is False
    monkeypatch.setenv("PORTFOLABS_ADMIN_EMAIL", "different-admin@example.com")
    assert admin.put("/api/portfolios/alex", json={"draft_content": content(template_id="neon-boulevard")}).status_code == 403
    assert admin.post("/api/portfolios/alex/publish").status_code == 403


def test_other_portfolios_section_persists_with_visibility_control(client):
    owner = login_as(make_user())
    links = [{"label": "Spiral portfolio", "url": "https://example.com/spiral"}]
    response = create(owner, alternate_portfolios_enabled=True, alternate_portfolios_heading="Not your style?", alternate_portfolios=links)
    assert response.status_code == 201
    assert owner.post("/api/portfolios/alex/publish").status_code == 200
    live = client.get("/api/public/alex").json()["published_content"]
    assert live["alternate_portfolios_enabled"] is True
    assert live["alternate_portfolios"] == links
    draft = response.json()["draft_content"]
    draft["alternate_portfolios_enabled"] = False
    assert owner.put("/api/portfolios/alex", json={"draft_content": draft}).status_code == 200
    assert owner.post("/api/portfolios/alex/publish").status_code == 200
    live = client.get("/api/public/alex").json()["published_content"]
    assert live["alternate_portfolios_enabled"] is False
    assert live["alternate_portfolios"] == links


def test_other_portfolios_validate_labels_addresses_and_limit(client):
    owner = login_as(make_user())
    for links in ([{"label": "Unsafe", "url": "javascript:alert(1)"}],
                  [{"label": "", "url": "https://example.com"}],
                  [{"label": "Too many", "url": "https://example.com"}] * 11):
        assert create(owner, alternate_portfolios=links).status_code == 422


def test_restoring_published_snapshot_discards_draft_without_changing_live(client):
    owner = login_as(make_user())
    assert create(owner).status_code == 201
    original = owner.post("/api/portfolios/alex/publish").json()
    live = original["published_content"]
    changed = {**live, "name": "Unpublished experiment"}
    saved = owner.put("/api/portfolios/alex", json={"draft_content": changed, "base_revision": original["revision"]}).json()
    assert saved["has_unpublished_changes"] is True
    reset = owner.put("/api/portfolios/alex", json={"draft_content": live, "base_revision": saved["revision"]})
    assert reset.status_code == 200
    assert reset.json()["draft_content"] == live
    assert reset.json()["has_unpublished_changes"] is False
    assert reset.json()["published_at"] == original["published_at"]
    assert client.get("/api/public/alex").json()["published_content"] == live


def test_independent_element_colors_publish_and_validate(client):
    owner = login_as(make_user())
    paints = {"editorial": [{"path": [2, 2, 1], "tags": ["main", "section", "h1"], "property": "color", "value": "#733977"}]}
    response = create(owner, element_colors=paints)
    assert response.status_code == 201
    assert response.json()["draft_content"]["element_colors"] == paints
    assert owner.post("/api/portfolios/alex/publish").status_code == 200
    assert client.get("/api/public/alex").json()["published_content"]["element_colors"] == paints
    for invalid in [
        {"path": [0], "property": "color", "value": "#733977"},
        {"path": [1], "tags": ["div", "p"], "property": "color", "value": "#733977"},
        {"path": [1], "property": "position", "value": "#733977"},
        {"path": [1], "property": "color", "value": "red;display:none"},
    ]:
        assert create(owner, slug="invalid-paint", element_colors={"editorial": [invalid]}).status_code == 422

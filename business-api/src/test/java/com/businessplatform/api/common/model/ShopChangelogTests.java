package com.businessplatform.api.common.model;

import org.junit.jupiter.api.Test;
import org.w3c.dom.Document;
import org.w3c.dom.Element;

import javax.xml.parsers.DocumentBuilderFactory;
import javax.xml.xpath.XPathFactory;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ShopChangelogTests {

    @Test
    void tableCreationChangesetsRecheckMissingTablesOnEveryStartup() throws Exception {
        Document document = read("changes/database_schema.xml");

        for (String table : List.of(
                "users", "category", "product", "product_variant", "product_image", "orders", "order_item",
                "billing_address")) {
            var createTables = document.getElementsByTagName("createTable");
            Element changeSet = null;
            Element createTable = null;
            for (int index = 0; index < createTables.getLength(); index++) {
                Element candidate = (Element) createTables.item(index);
                if (candidate.getAttribute("tableName").equals(table)) {
                    createTable = candidate;
                    changeSet = (Element) candidate.getParentNode();
                    break;
                }
            }

            assertThat(changeSet).isNotNull();
            assertThat(createTable).isNotNull();
            Element guard = (Element) changeSet.getElementsByTagName("preConditions").item(0);
            Element tableExists = (Element) guard.getElementsByTagName("tableExists").item(0);

            assertThat(changeSet.getAttribute("runAlways")).isEqualTo("true");
            assertThat(changeSet.getAttribute("runOnChange")).isEqualTo("true");
            assertThat(guard.getAttribute("onFail")).isEqualTo("MARK_RAN");
            assertThat(tableExists.getParentNode().getNodeName()).isEqualTo("not");
            assertThat(tableExists.getAttribute("tableName")).isEqualTo(table);
            assertThat(createTable.getAttribute("tableName")).isEqualTo(table);
            assertThat(changeSet.getElementsByTagName("createTable").getLength()).isEqualTo(1);
            assertThat(changeSet.getElementsByTagName("addColumn").getLength()).isZero();
            assertThat(changeSet.getElementsByTagName("renameTable").getLength()).isZero();
            var columns = createTable.getElementsByTagName("column");
            for (int index = 0; index < columns.getLength(); index++) {
                assertThat(((Element) columns.item(index)).getAttribute("name")).matches("[a-z][a-z0-9_]*");
            }
        }
    }

    @Test
    void singleMockFileRequiresContextAndSkipsExistingMockDatasets() throws Exception {
        Document document = read("mock/populate_mock_data.xml");
        var changeSets = document.getElementsByTagName("changeSet");

        assertThat(changeSets.getLength()).isEqualTo(9);
        assertThat(document.getElementsByTagName("insert").getLength()).isEqualTo(39);
        var xpath = XPathFactory.newInstance().newXPath();
        assertThat(xpath.evaluate("count(//insert[@tableName='users']/column[@name='id' and normalize-space(@value)])",
                document)).isEqualTo("2");

        for (int index = 0; index < changeSets.getLength(); index++) {
            Element changeSet = (Element) changeSets.item(index);
            assertThat(changeSet.getAttribute("context")).isEqualTo("@mock");
            assertThat(changeSet.getAttribute("runAlways")).isEqualTo("true");
            if (changeSet.getElementsByTagName("insert").getLength() == 0) {
                continue;
            }

            Element guard = (Element) changeSet.getElementsByTagName("preConditions").item(0);
            Element count = (Element) guard.getElementsByTagName("sqlCheck").item(0);

            assertThat(guard.getAttribute("onFail")).isEqualTo("MARK_RAN");
            assertThat(count.getAttribute("expectedResult")).isEqualTo("0");
            assertThat(count.getTextContent()).contains("SELECT COUNT(*) FROM shop.");
        }
    }

    @Test
    void usersDefaultToUserAndRestrictRolesAndDuplicateEmails() throws Exception {
        Document document = read("changes/database_schema.xml");
        var changeSets = document.getElementsByTagName("changeSet");
        Element usersChangeSet = null;
        for (int index = 0; index < changeSets.getLength(); index++) {
            Element changeSet = (Element) changeSets.item(index);
            if (changeSet.getAttribute("id").equals("createAppUser")) {
                usersChangeSet = changeSet;
                break;
            }
        }

        assertThat(usersChangeSet).isNotNull();
        var columns = usersChangeSet.getElementsByTagName("column");
        Element role = null;
        for (int index = 0; index < columns.getLength(); index++) {
            Element column = (Element) columns.item(index);
            if (column.getAttribute("name").equals("role")) {
                role = column;
            }
        }

        assertThat(role).isNotNull();
        assertThat(role.getAttribute("defaultValue")).isEqualTo("USER");
        assertThat(usersChangeSet.getElementsByTagName("sql").item(0).getTextContent())
                .contains("CHECK (role IN ('ADMIN', 'USER'))")
                .contains("CREATE UNIQUE INDEX users_email_unique ON shop.users (lower(trim(email)))");
    }

    private Document read(String file) throws Exception {
        try (var resource = getClass().getResourceAsStream("/db/changelog/" + file)) {
            assertThat(resource).isNotNull();

            return DocumentBuilderFactory.newInstance().newDocumentBuilder().parse(resource);
        }
    }
}

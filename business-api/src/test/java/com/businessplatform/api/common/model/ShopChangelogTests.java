package com.businessplatform.api.common.model;

import org.junit.jupiter.api.Test;
import org.w3c.dom.Document;
import org.w3c.dom.Element;

import javax.xml.parsers.DocumentBuilderFactory;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ShopChangelogTests {

    @Test
    void currentCreationFilesRecheckMissingTablesOnEveryStartup() throws Exception {
        for (String table : List.of("app_user", "category", "product", "product_variant", "product_image", "shop_order", "order_item")) {
            Document document = read("changes/create_" + table + ".xml");
            Element changeSet = (Element) document.getElementsByTagName("changeSet").item(0);
            Element guard = (Element) document.getElementsByTagName("preConditions").item(0);
            Element tableExists = (Element) guard.getElementsByTagName("tableExists").item(0);
            Element createTable = (Element) document.getElementsByTagName("createTable").item(0);

            assertThat(changeSet.getAttribute("runAlways")).isEqualTo("true");
            assertThat(changeSet.getAttribute("runOnChange")).isEqualTo("true");
            assertThat(guard.getAttribute("onFail")).isEqualTo("MARK_RAN");
            assertThat(tableExists.getParentNode().getNodeName()).isEqualTo("not");
            assertThat(tableExists.getAttribute("tableName")).isEqualTo(table);
            assertThat(createTable.getAttribute("tableName")).isEqualTo(table);
            assertThat(document.getElementsByTagName("createTable").getLength()).isEqualTo(1);
            assertThat(document.getElementsByTagName("addColumn").getLength()).isZero();
            assertThat(document.getElementsByTagName("renameTable").getLength()).isZero();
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

        assertThat(changeSets.getLength()).isEqualTo(6);
        assertThat(document.getElementsByTagName("insert").getLength()).isEqualTo(34);
        for (int index = 0; index < changeSets.getLength(); index++) {
            Element changeSet = (Element) changeSets.item(index);
            Element guard = (Element) changeSet.getElementsByTagName("preConditions").item(0);
            Element count = (Element) guard.getElementsByTagName("sqlCheck").item(0);

            assertThat(changeSet.getAttribute("context")).isEqualTo("@mock");
            assertThat(changeSet.getAttribute("runAlways")).isEqualTo("true");
            assertThat(guard.getAttribute("onFail")).isEqualTo("MARK_RAN");
            assertThat(count.getAttribute("expectedResult")).isEqualTo("0");
            assertThat(count.getTextContent()).contains("SELECT COUNT(*) FROM shop.");
        }
    }

    @Test
    void usersDefaultToUserAndRestrictRolesAndDuplicateEmails() throws Exception {
        Document document = read("changes/create_app_user.xml");
        var columns = document.getElementsByTagName("column");
        Element role = null;
        for (int index = 0; index < columns.getLength(); index++) {
            Element column = (Element) columns.item(index);
            if (column.getAttribute("name").equals("role")) {
                role = column;
            }
        }

        assertThat(role).isNotNull();
        assertThat(role.getAttribute("defaultValue")).isEqualTo("USER");
        assertThat(document.getElementsByTagName("sql").item(0).getTextContent())
                .contains("CHECK (role IN ('ADMIN', 'USER'))")
                .contains("CREATE UNIQUE INDEX app_user_email_unique ON shop.app_user (lower(trim(email)))");
    }

    private Document read(String file) throws Exception {
        try (var resource = getClass().getResourceAsStream("/db/changelog/" + file)) {
            assertThat(resource).isNotNull();

            return DocumentBuilderFactory.newInstance().newDocumentBuilder().parse(resource);
        }
    }
}
